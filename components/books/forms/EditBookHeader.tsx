"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import type { ReactNode } from "react";

import InputBookCover from "@/components/books/forms/InputBookCover";
import { statusColor, statusLabel, typeLabel } from "@/lib/books/labels";
import type { ContentType, ReadingStatus } from "@/generated/prisma/enums";

function ratingStars(rating: number | null) {
  if (!rating) {
    return null;
  }

  const value = Math.min(Math.max(Math.round(rating), 0), 5);

  return "★".repeat(value) + "☆".repeat(5 - value);
}

/* Cabeçalho da página do livro: capa, título e autor editáveis, tipo, nota e status. */
export default function EditBookHeader({
  book,
  onCoverSelected,
  shelvesSlot,
}: {
  book: {
    id: number;
    title: string;
    creator: string | null;
    type: ContentType;
    status: ReadingStatus;
    rating: number | null;
    coverUrl: string | null;
    filePath: string | null;
  };
  onCoverSelected: (input: HTMLInputElement) => void;
  shelvesSlot?: ReactNode;
}) {
  const stars = ratingStars(book.rating);

  return (
    <header className="grid grid-cols-[100px_minmax(0,1fr)] items-end gap-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-8">
      <div className="relative flex aspect-[3/4] w-full flex-col shadow-[5px_5px_0_rgb(0_0_0/0.45)]">
        <InputBookCover
          src={book.coverUrl ?? ""}
          alt={`Capa de ${book.title}`}
          onFileSelected={onCoverSelected}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-2 sm:gap-3">
        <input
          type="text"
          name="title"
          defaultValue={book.title}
          aria-label="Título"
          required
          className="title-shelf -mx-2 min-w-0 border border-transparent bg-transparent px-2 text-4xl text-contrast outline-none transition-colors hover:border-contrast/15 focus:border-interaction sm:text-6xl lg:text-7xl"
        />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-contrast/70 sm:text-[15px]">
          <input
            type="text"
            name="creator"
            defaultValue={book.creator ?? ""}
            aria-label="Autor"
            placeholder="Autor"
            required
            size={Math.max((book.creator ?? "").length, 6)}
            className="-mx-2 max-w-full border border-transparent bg-transparent px-2 py-0.5 text-contrast/70 outline-none transition-colors placeholder:text-contrast/35 hover:border-contrast/15 focus:border-interaction"
          />

          <span aria-hidden="true">·</span>
          <span>{typeLabel[book.type]}</span>

          {stars && (
            <>
              <span aria-hidden="true">·</span>
              <span aria-label={`Nota ${book.rating} de 5`}>{stars}</span>
            </>
          )}

          <span className="inline-flex items-center gap-1.5 bg-secondary px-2 py-1 text-xs font-medium text-contrast">
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${statusColor[book.status]}`}
            />
            {statusLabel[book.status]}
          </span>

          {book.filePath && (
            <Link
              href={`/read/${book.id}`}
              className="btn-shelf ml-auto bg-danger text-primary hover:bg-contrast max-sm:w-full"
            >
              <BookOpen size={18} aria-hidden="true" />
              Ler agora
            </Link>
          )}
        </div>

        {shelvesSlot}
      </div>
    </header>
  );
}
