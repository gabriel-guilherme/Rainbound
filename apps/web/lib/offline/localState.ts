import type { Bookmark, ReaderProgress } from "@/components/reader/readerTypes";

import { emitChange, getOfflineBook, removeOfflineBook, type OfflineBook } from "./books";
import { isOfflineStorageSupported, putItem } from "./db";
import type { OfflineBookState } from "@rainbound/core/offline/rules";

/*
 * Mudanças na cópia local de um livro baixado: progresso e marcadores do
 * leitor, e o estado que vem do servidor ao sincronizar.
 */

/* Uma mudança por vez: ler e gravar em paralelo perderia uma delas. */
let updates: Promise<unknown> = Promise.resolve();

function updateBook(bookId: number, change: (book: OfflineBook) => OfflineBook) {
  if (!isOfflineStorageSupported()) return Promise.resolve();

  const run = updates.then(async () => {
    const book = await getOfflineBook(bookId);

    if (!book) return;

    await putItem("books", change(book));
    emitChange();
  });

  updates = run.catch(() => undefined);

  return run;
}

/* Progresso salvo pelo leitor (offline ou não): mantém a cópia do aparelho em dia. */
export function setLocalProgress(bookId: number, progress: ReaderProgress) {
  return updateBook(bookId, (book) => ({ ...book, progress })).catch(() => undefined);
}

export function setLocalBookmarks(bookId: number, change: (bookmarks: Bookmark[]) => Bookmark[]) {
  return updateBook(bookId, (book) => ({ ...book, bookmarks: change(book.bookmarks) }));
}

/*
 * Estado vindo do servidor depois de sincronizar. Livro que sumiu (apagado
 * ou de outra conta) sai do aparelho.
 */
export async function applyServerStates(states: Record<number, OfflineBookState>) {
  for (const [key, state] of Object.entries(states)) {
    const bookId = Number(key);

    if (state === null) {
      await removeOfflineBook(bookId);
    } else {
      await updateBook(bookId, (book) => ({
        ...book,
        progress: state.progress ?? book.progress,
        bookmarks: state.bookmarks,
      }));
    }
  }
}
