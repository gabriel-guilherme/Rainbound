import { useMemo, useState } from "react";

import type { Bookmark, ReaderProgress } from "@rainbound/core/reading/readerData";

import { createBookmark, deleteBookmark, renameBookmark as renameBookmarkRequest } from "./queries";

function byPosition(a: Bookmark, b: Bookmark) {
  return a.currentPosition - b.currentPosition || a.id - b.id;
}

/*
 * Marcadores com nome do livro, os mesmos do site: a lista em ordem de
 * posição e criar (na posição atual), renomear e apagar. "Onde parei" (o
 * progresso salvo) fica em useReaderProgress.
 */
export function useBookmarks(bookId: number, initial: Bookmark[], current: ReaderProgress | null) {
  const [list, setList] = useState(initial);
  const bookmarks = useMemo(() => [...list].sort(byPosition), [list]);

  async function addBookmark(name: string) {
    if (!current) return;

    const bookmark = await createBookmark(bookId, name.trim(), current);

    setList((items) => [...items, bookmark]);
  }

  async function renameBookmark(bookmarkId: number, name: string) {
    const bookmark = await renameBookmarkRequest(bookId, bookmarkId, name.trim());

    setList((items) => items.map((item) => (item.id === bookmark.id ? bookmark : item)));
  }

  async function removeBookmark(bookmarkId: number) {
    await deleteBookmark(bookId, bookmarkId);
    setList((items) => items.filter((item) => item.id !== bookmarkId));
  }

  return { bookmarks, addBookmark, renameBookmark, removeBookmark };
}
