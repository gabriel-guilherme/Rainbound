"use client";

import { BookOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { formatStorageSize } from "@rainbound/core/books/files";
import type { OfflineBook } from "@/lib/offline/books";

import OfflineBookCard from "./OfflineBookCard";

/* Um livro baixado na lista offline: capa guardada, progresso, tamanho, Ler e Remover. */
export default function OfflineBookItem({
  book,
  pendingText,
  onRead,
  onRemove,
}: {
  book: OfflineBook;
  pendingText?: string;
  onRead: () => void;
  onRemove: () => void;
}) {
  const coverSrc = useObjectUrl(book.cover);

  return (
    <OfflineBookCard
      title={book.title}
      coverSrc={coverSrc}
      details={`${book.format} · ${formatStorageSize(book.size)}`}
      percentage={book.progress?.percentage ?? 0}
      pendingText={pendingText}
      readAction={
        <button
          type="button"
          onClick={onRead}
          className="btn-shelf bg-danger text-primary hover:bg-contrast"
        >
          <BookOpen size={16} aria-hidden="true" />
          Ler
        </button>
      }
      removeLabel="Remover do aparelho"
      confirmMessage={`Remover “${book.title}” do aparelho?`}
      onRemove={onRemove}
    />
  );
}

/* URL temporária de um Blob, liberada ao trocar ou desmontar. */
function useObjectUrl(blob: Blob | null) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }

    const next = URL.createObjectURL(blob);

    setUrl(next);

    return () => URL.revokeObjectURL(next);
  }, [blob]);

  return url;
}
