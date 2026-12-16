"use client";

import { useCallback, useEffect, useState } from "react";

import { listOfflineBooks, subscribeOfflineBooks, type OfflineBook } from "@/lib/offline/books";

/*
 * Livros baixados no aparelho, atualizados quando algo muda (nesta aba ou
 * em outra). `null` enquanto carrega.
 */
export function useOfflineBooks() {
  const [books, setBooks] = useState<OfflineBook[] | null>(null);

  const reload = useCallback(() => {
    listOfflineBooks()
      .then(setBooks)
      .catch(() => setBooks([]));
  }, []);

  useEffect(() => {
    reload();

    return subscribeOfflineBooks(reload);
  }, [reload]);

  return books;
}
