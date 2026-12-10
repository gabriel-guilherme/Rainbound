import type { Bookmark, ReaderProgress } from "@/components/reader/readerTypes";
import {
  bookmarkSelect,
  isBookmarkId,
  parseBookmarkName,
  parseReadingProgress,
  saveReadingProgress,
  setReadingProgress,
  updateStatusFromProgress,
} from "@/lib/reading/progress";
import { prisma } from "@/lib/services/prisma";

import {
  MAX_SYNC_BOOKS,
  MAX_SYNC_OPS,
  type OfflineBookState,
  type OfflineOp,
  type OfflineSyncRequest,
} from "./rules";

/*
 * Aplica as mudanças feitas no leitor sem internet (/api/offline-sync) e
 * devolve o estado dos livros baixados. Tudo filtrado pelo dono: mudança
 * em livro de outra pessoa (ou apagado) é ignorada, e o livro volta como
 * null para sair do aparelho.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

/* Progresso com lugar para onde voltar (o leitor sempre manda o locator). */
function parseProgress(bookId: unknown, value: unknown) {
  const parsed = parseReadingProgress(bookId, value);

  return parsed?.progress.locator ? { bookId: parsed.bookId, progress: parsed.progress } : null;
}

function parseOp(value: unknown): OfflineOp | null {
  if (!isRecord(value) || !isTimestamp(value.at)) return null;

  const { kind, bookId, at } = value;

  switch (kind) {
    case "progress": {
      const parsed = parseProgress(bookId, value.progress);

      return parsed && typeof value.force === "boolean"
        ? {
            kind,
            bookId: parsed.bookId,
            progress: { ...parsed.progress, locator: parsed.progress.locator ?? "" },
            force: value.force,
            at,
          }
        : null;
    }
    case "bookmark-create": {
      const parsed = parseProgress(bookId, value.progress);
      const name = parseBookmarkName(value.name);

      return parsed && name && typeof value.tempId === "number"
        ? {
            kind,
            bookId: parsed.bookId,
            tempId: value.tempId,
            name,
            progress: { ...parsed.progress, locator: parsed.progress.locator ?? "" },
            at,
          }
        : null;
    }
    case "bookmark-rename": {
      const name = parseBookmarkName(value.name);

      return isBookmarkId(bookId) && isBookmarkId(value.bookmarkId) && name
        ? { kind, bookId, bookmarkId: value.bookmarkId, name, at }
        : null;
    }
    case "bookmark-delete":
      return isBookmarkId(bookId) && isBookmarkId(value.bookmarkId)
        ? { kind, bookId, bookmarkId: value.bookmarkId, at }
        : null;
    default:
      return null;
  }
}

/* Confere o corpo do pedido. Entradas inválidas são descartadas, não o envio inteiro. */
export function parseOfflineSync(body: unknown): OfflineSyncRequest | null {
  if (!isRecord(body) || !Array.isArray(body.ops) || !Array.isArray(body.bookIds)) return null;

  if (body.ops.length > MAX_SYNC_OPS || body.bookIds.length > MAX_SYNC_BOOKS) return null;

  return {
    ops: body.ops.map(parseOp).filter((op): op is OfflineOp => op !== null),
    bookIds: [...new Set(body.bookIds.filter(isBookmarkId))],
  };
}

async function applyOp(op: OfflineOp) {
  switch (op.kind) {
    case "progress": {
      if (op.force) {
        /* "Salvar aqui" offline não passa por cima de um progresso salvo depois. */
        const current = await prisma.readingProgress.findUnique({
          where: { bookId: op.bookId },
          select: { updatedAt: true },
        });

        if (current && current.updatedAt.getTime() > op.at) return false;

        await setReadingProgress(op.bookId, op.progress);
      } else if (!(await saveReadingProgress(op.bookId, op.progress))) {
        return false;
      }

      return updateStatusFromProgress(op.bookId, op.progress.percentage);
    }
    case "bookmark-create": {
      /* Reenvio (a resposta se perdeu depois de gravar): não duplica. */
      const existing = await prisma.bookmark.findFirst({
        where: { bookId: op.bookId, name: op.name, locator: op.progress.locator },
        select: { id: true },
      });

      if (!existing) {
        await prisma.bookmark.create({
          data: { bookId: op.bookId, name: op.name, ...op.progress },
        });
      }

      return false;
    }
    case "bookmark-rename":
      await prisma.bookmark.updateMany({
        where: { id: op.bookmarkId, bookId: op.bookId },
        data: { name: op.name },
      });
      return false;
    case "bookmark-delete":
      await prisma.bookmark.deleteMany({ where: { id: op.bookmarkId, bookId: op.bookId } });
      return false;
  }
}

/*
 * Aplica as mudanças na ordem em que aconteceram. Devolve os livros cujo
 * status mudou (para revalidar a estante) e o estado dos livros baixados.
 */
export async function applyOfflineSync(userId: string, { ops, bookIds }: OfflineSyncRequest) {
  const ids = [...new Set([...bookIds, ...ops.map((op) => op.bookId)])];

  const owned = new Set(
    (
      await prisma.book.findMany({
        where: { id: { in: ids }, userId, filePath: { not: null } },
        select: { id: true },
      })
    ).map((book) => book.id),
  );

  const statusChanged: number[] = [];

  for (const op of ops) {
    if (!owned.has(op.bookId)) continue;

    if ((await applyOp(op)) && !statusChanged.includes(op.bookId)) {
      statusChanged.push(op.bookId);
    }
  }

  const states = await getOfflineBookStates(bookIds, owned);

  return { statusChanged, states };
}

async function getOfflineBookStates(bookIds: number[], owned: Set<number>) {
  const ownedIds = bookIds.filter((id) => owned.has(id));

  const [progress, bookmarks] = await Promise.all([
    prisma.readingProgress.findMany({
      where: { bookId: { in: ownedIds } },
      select: { bookId: true, currentPosition: true, totalPositions: true, percentage: true, locator: true },
    }),
    prisma.bookmark.findMany({
      where: { bookId: { in: ownedIds } },
      select: { ...bookmarkSelect, bookId: true },
      orderBy: [{ currentPosition: "asc" }, { id: "asc" }],
    }),
  ]);

  const states: Record<number, OfflineBookState> = {};

  for (const id of bookIds) {
    states[id] = owned.has(id) ? { progress: null, bookmarks: [] } : null;
  }

  for (const { bookId, ...item } of progress) {
    const state = states[bookId];

    if (state) {
      state.progress = {
        currentPosition: item.currentPosition,
        totalPositions: item.totalPositions ?? 0,
        percentage: item.percentage,
        locator: item.locator ?? "",
      } satisfies ReaderProgress;
    }
  }

  for (const { bookId, ...bookmark } of bookmarks) {
    states[bookId]?.bookmarks.push(bookmark satisfies Bookmark);
  }

  return states;
}
