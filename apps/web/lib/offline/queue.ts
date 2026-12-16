import type { ReaderProgress } from "@/components/reader/readerTypes";
import { flushReadingTime } from "@/components/reading-streak/readingTimeSync";

import { listOfflineBooks } from "./books";
import { getAll, isOfflineStorageSupported, withStores } from "./db";
import { applyServerStates } from "./localState";
import {
  MAX_SYNC_BOOKS,
  MAX_SYNC_OPS,
  OFFLINE_SYNC_ENDPOINT,
  type OfflineOp,
  type OfflineSyncResponse,
} from "@rainbound/core/offline/rules";

/*
 * Fila das mudanças feitas sem internet (progresso e marcadores) e o envio
 * a /api/offline-sync quando a conexão volta. Uma rota, e não uma Server
 * Action: a página offline pode ser de um build antigo, e o id de uma
 * action muda a cada build.
 */

/* Título e capa: só para mostrar o que está esperando (não sobem). */
type QueuedBook = { title?: string; coverUrl?: string | null };
type QueuedOp = OfflineOp & QueuedBook & { seq: number };

function toOfflineOp(item: QueuedOp): OfflineOp {
  const op: Partial<QueuedOp> = { ...item };

  delete op.seq;
  delete op.title;
  delete op.coverUrl;

  return op as OfflineOp;
}

/*
 * Junta com o que já está na fila:
 * - progresso: uma entrada por livro (a mais nova; "Salvar aqui" no meio
 *   continua valendo como forçado);
 * - renomear/apagar um marcador criado offline (id negativo) muda ou tira
 *   a criação que ainda não subiu.
 */
export async function enqueueOfflineOp(op: OfflineOp, book: QueuedBook = {}) {
  if (!isOfflineStorageSupported()) return;

  await withStores(["queue"], (store) => {
    const queue = store("queue");
    const request = queue.getAll();

    request.onsuccess = () => {
      const items = request.result as QueuedOp[];

      if (op.kind === "progress") {
        const previous = items.filter((item) => item.kind === "progress" && item.bookId === op.bookId);
        const force = op.force || previous.some((item) => item.kind === "progress" && item.force);

        previous.forEach((item) => queue.delete(item.seq));
        queue.add({ ...op, ...book, force });
        return;
      }

      if ((op.kind === "bookmark-rename" || op.kind === "bookmark-delete") && op.bookmarkId < 0) {
        const created = items.find(
          (item) => item.kind === "bookmark-create" && item.tempId === op.bookmarkId,
        );

        if (created && created.kind === "bookmark-create") {
          if (op.kind === "bookmark-delete") queue.delete(created.seq);
          else queue.put({ ...created, name: op.name });
        }

        return;
      }

      queue.add({ ...op, ...book });
    };
  });

  scheduleFlush();
}

/// Envio

const STATE_REFRESH_MS = 5 * 60 * 1000;
let lastRefresh = 0;
let flushing: Promise<void> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

/* Tenta subir logo (ex.: a internet voltou entre uma mudança e outra). */
function scheduleFlush() {
  if (retryTimer) clearTimeout(retryTimer);

  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (navigator.onLine) void flushOfflineQueue();
  }, 2000);
}

/*
 * Sobe a fila e atualiza os livros baixados com o estado do servidor (o
 * progresso pode ter andado em outro aparelho). Sem mudanças na fila, só
 * atualiza a cada STATE_REFRESH_MS, a não ser com `force`.
 *
 * Devolve false se não conseguiu (sem internet, sem sessão, erro).
 */
export function flushOfflineQueue({ force = false } = {}): Promise<boolean> {
  if (!isOfflineStorageSupported()) return Promise.resolve(true);

  if (!flushing) {
    flushing = runExclusive(() => flush(force)).finally(() => {
      flushing = null;
    });
  }

  return flushing.then(
    () => true,
    () => false,
  );
}

/* Uma aba por vez (outra aba enviaria a mesma fila). */
async function runExclusive(work: () => Promise<void>) {
  if (typeof navigator !== "undefined" && navigator.locks) {
    await navigator.locks.request("rainbound-offline-sync", work);
  } else {
    await work();
  }
}

async function flush(force: boolean) {
  /* Tempo lido offline também sobe (a sequência conta o dia certo). */
  void flushReadingTime("fetch");

  const ops = (await getAll<QueuedOp>("queue")).slice(0, MAX_SYNC_OPS);
  const bookIds = (await listOfflineBooks()).map((book) => book.id).slice(0, MAX_SYNC_BOOKS);

  if (ops.length === 0 && (bookIds.length === 0 || (!force && Date.now() - lastRefresh < STATE_REFRESH_MS))) {
    return;
  }

  const response = await fetch(OFFLINE_SYNC_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ops: ops.map(toOfflineOp), bookIds }),
  });

  if (!response.ok) throw new Error(`Sincronização respondeu ${response.status}.`);

  const data = (await response.json()) as OfflineSyncResponse;

  if (ops.length > 0) {
    await withStores(["queue"], (store) => ops.forEach((op) => store("queue").delete(op.seq)));
  }

  await applyServerStates(data.books);
  lastRefresh = Date.now();
}

/* O que está esperando para subir, por livro (lista da página /offline). */
export type PendingBook = {
  bookId: number;
  title: string | null;
  coverUrl: string | null;
  progress: ReaderProgress | null;
  bookmarkChanges: number;
};

export async function listPendingBooks(): Promise<PendingBook[]> {
  if (!isOfflineStorageSupported()) return [];

  const books = new Map<number, PendingBook>();

  for (const op of await getAll<QueuedOp>("queue")) {
    const book = books.get(op.bookId) ?? {
      bookId: op.bookId,
      title: null,
      coverUrl: null,
      progress: null,
      bookmarkChanges: 0,
    };

    book.title = op.title ?? book.title;
    book.coverUrl = op.coverUrl ?? book.coverUrl;

    if (op.kind === "progress") book.progress = op.progress;
    else book.bookmarkChanges += 1;

    books.set(op.bookId, book);
  }

  return [...books.values()];
}

/* Joga fora as mudanças de um livro que ainda não subiram. */
export async function discardPending(bookId: number) {
  const ops = await getAll<QueuedOp>("queue");

  await withStores(["queue"], (store) =>
    ops.filter((op) => op.bookId === bookId).forEach((op) => store("queue").delete(op.seq)),
  );
}

/* Há mudanças esperando para subir? (aviso antes de sair da conta) */
export async function hasPendingOfflineOps() {
  if (!isOfflineStorageSupported()) return false;

  try {
    return (await getAll("queue")).length > 0;
  } catch {
    return false;
  }
}

/*
 * Falha de rede numa Server Action ou fetch (sem internet, ou a conexão
 * caiu no meio): a mudança vai para a fila em vez de se perder.
 */
export function isNetworkError(error: unknown) {
  return (typeof navigator !== "undefined" && !navigator.onLine) || error instanceof TypeError;
}
