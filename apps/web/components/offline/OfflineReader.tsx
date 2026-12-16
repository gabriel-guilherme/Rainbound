"use client";

import { useEffect, useState } from "react";

import Reader from "@/components/reader/Reader";
import { getOfflineBook, type OfflineBook } from "@/lib/offline/books";
import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

/*
 * Leitor de um livro baixado: o mesmo Reader, em modo offline. O arquivo
 * vem do aparelho (fetchBookFile acha a cópia pelo caminho de `fileUrl`).
 */
export default function OfflineReader({ bookId }: { bookId: number }) {
  const [book, setBook] = useState<OfflineBook | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    getOfflineBook(bookId)
      .then((found) => {
        if (!cancelled) setBook(found ?? null);
      })
      .catch(() => {
        if (!cancelled) setBook(null);
      });

    return () => {
      cancelled = true;
    };
  }, [bookId]);

  if (book === undefined) {
    return <div className="min-h-dvh bg-darkest" />;
  }

  if (book === null) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-darkest px-6 text-center">
        <p className="title-shelf text-3xl">Este livro não está no aparelho.</p>
        <a href={OFFLINE_PATH} className="text-sm text-danger underline-offset-4 hover:underline">
          Ver os livros baixados
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-darkest text-contrast">
      <Reader
        key={book.id}
        bookId={book.id}
        bookUrl={book.fileUrl}
        title={book.title}
        format={book.format}
        type={book.type}
        locator={book.progress?.locator}
        savedProgress={book.progress}
        bookmarks={book.bookmarks}
        streak={book.streak}
        preferences={book.preferences}
        nextVolume={null}
        offline
      />
    </div>
  );
}
