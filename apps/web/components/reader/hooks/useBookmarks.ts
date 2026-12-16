"use client";

import { useEffect, useMemo, useState } from "react";

import {
  createBookmark,
  deleteBookmark,
  renameBookmark as renameBookmarkAction,
} from "@/app/read/actions";
import { getOfflineBook, subscribeOfflineBooks } from "@/lib/offline/books";
import { setLocalBookmarks } from "@/lib/offline/localState";
import { enqueueOfflineOp } from "@/lib/offline/queue";

import type { Bookmark, ReaderProgress } from "../readerTypes";

/*
 * Marcadores com nome do livro (modelo Bookmark): a lista na tela e as
 * ações de criar (na posição atual), renomear e apagar. "Onde parei" (o
 * progresso salvo) fica em useReaderProgress.
 *
 * Livro baixado: a cópia do aparelho acompanha as mudanças. No leitor
 * offline (`offline`), tudo vai para o aparelho e para a fila; marcador
 * criado assim tem id negativo até subir, e a lista se atualiza com a do
 * servidor depois da sincronização.
 */
function byPosition(a: Bookmark, b: Bookmark) {
  return a.currentPosition - b.currentPosition || a.id - b.id;
}

/* Id provisório (negativo) de um marcador criado sem internet. */
let lastTempId = 0;

function nextTempId() {
  lastTempId = Math.min(lastTempId - 1, -Date.now());

  return lastTempId;
}

function mirror(bookId: number, change: (items: Bookmark[]) => Bookmark[]) {
  void setLocalBookmarks(bookId, change).catch(() => undefined);
}

export function useBookmarks(
  bookId: number,
  initialBookmarks: Bookmark[],
  current: ReaderProgress | null,
  offline = false,
) {
  const [list, setBookmarks] = useState(initialBookmarks);
  const bookmarks = useMemo(() => [...list].sort(byPosition), [list]);

  /* Offline: a sincronização troca os ids provisórios pelos do servidor. */
  useEffect(() => {
    if (!offline) return;

    return subscribeOfflineBooks(() => {
      void getOfflineBook(bookId).then((book) => {
        if (book) setBookmarks(book.bookmarks);
      });
    });
  }, [bookId, offline]);

  async function addBookmark(name: string) {
    if (!current) return;

    if (offline) {
      const bookmark: Bookmark = { id: nextTempId(), name: name.trim(), ...current };

      setBookmarks((items) => [...items, bookmark]);
      mirror(bookId, (items) => [...items, bookmark]);
      await enqueueOfflineOp({
        kind: "bookmark-create",
        bookId,
        tempId: bookmark.id,
        name: bookmark.name,
        progress: current,
        at: Date.now(),
      });
      return;
    }

    const bookmark = await createBookmark(bookId, name, current);

    setBookmarks((items) => [...items, bookmark]);
    mirror(bookId, (items) => [...items, bookmark]);
  }

  async function renameBookmark(bookmarkId: number, name: string) {
    if (offline) {
      const rename = (items: Bookmark[]) =>
        items.map((item) => (item.id === bookmarkId ? { ...item, name: name.trim() } : item));

      setBookmarks(rename);
      mirror(bookId, rename);
      await enqueueOfflineOp({ kind: "bookmark-rename", bookId, bookmarkId, name, at: Date.now() });
      return;
    }

    const bookmark = await renameBookmarkAction(bookId, bookmarkId, name);
    const rename = (items: Bookmark[]) =>
      items.map((item) => (item.id === bookmark.id ? bookmark : item));

    setBookmarks(rename);
    mirror(bookId, rename);
  }

  async function removeBookmark(bookmarkId: number) {
    const remove = (items: Bookmark[]) => items.filter((item) => item.id !== bookmarkId);

    if (offline) {
      setBookmarks(remove);
      mirror(bookId, remove);
      await enqueueOfflineOp({ kind: "bookmark-delete", bookId, bookmarkId, at: Date.now() });
      return;
    }

    await deleteBookmark(bookId, bookmarkId);

    setBookmarks(remove);
    mirror(bookId, remove);
  }

  return { bookmarks, addBookmark, renameBookmark, removeBookmark };
}
