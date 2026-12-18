"use client";

import Link from "next/link";
import { BookOpen, Star } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { removeBookCover } from "@/app/(main)/library/[id]/actions";
import InputBookCover from "@/components/books/forms/InputBookCover";
import { formatCreators, joinCreators, parseCreatorsText } from "@rainbound/core/books/creators";
import { statusLabel, typeLabel } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import type { ContentType, ReadingStatus } from "@rainbound/db/enums";

const RATINGS = [1, 2, 3, 4, 5];

const COVER_MIN_HEIGHT = 200;
const COVER_MAX_HEIGHT = 400;

/*
 * Do sm para cima, a capa acompanha a altura das informações ao lado
 * (título longo = capa maior). No celular ela fica em cima, com largura fixa.
 */
function useCoverHeight() {
  const infoRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const info = infoRef.current;
    if (!info) return;

    const media = window.matchMedia("(min-width: 40rem)");

    function measure() {
      setHeight(
        media.matches
          ? Math.min(Math.max(info!.offsetHeight, COVER_MIN_HEIGHT), COVER_MAX_HEIGHT)
          : null,
      );
    }

    const observer = new ResizeObserver(measure);
    observer.observe(info);
    media.addEventListener("change", measure);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", measure);
    };
  }, []);

  return { infoRef, height };
}

function RatingDisplay({ rating }: { rating: number }) {
  const value = Math.min(Math.max(Math.round(rating), 0), 5);

  return (
    <span role="img" aria-label={`Nota ${value} de 5`} className="inline-flex">
      {RATINGS.map((star) => (
        <Star
          key={star}
          size={14}
          aria-hidden="true"
          fill={star <= value ? "currentColor" : "none"}
          className={star <= value ? "text-danger" : "text-contrast/30"}
        />
      ))}
    </span>
  );
}

/* Mesma fonte e espaçamento no título e no espelho que dita a altura. */
const titleClass =
  "title-shelf col-start-1 row-start-1 -mx-2 border border-transparent px-2 py-1 text-[2.75rem] max-sm:text-center sm:text-6xl lg:text-7xl";

/*
 * Título que quebra linha (títulos longos eram cortados num input de uma
 * linha): o espelho invisível dá a altura ao textarea. Enter salva em vez
 * de pular linha.
 */
function TitleInput({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);

  return (
    <span data-tour="book-header" className="grid w-full min-w-0">
      <span aria-hidden="true" className={`${titleClass} invisible whitespace-pre-wrap break-words`}>
        {value || " "}{" "}
      </span>

      <textarea
        name="title"
        value={value}
        /* Quebra de linha colada vira espaço: o título é uma linha só. */
        onChange={(event) => setValue(event.target.value.replace(/\n/g, " "))}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        aria-label="Título"
        required
        rows={1}
        className={`${titleClass} overflow-hidden bg-transparent [field-sizing:fixed] text-contrast outline-none transition-colors hover:border-contrast/15 focus:border-interaction`}
      />
    </span>
  );
}

/*
 * Campo dos autores com a largura do próprio texto: um espelho invisível do
 * valor ocupa a mesma célula do grid e dita a largura (o `size` do input
 * media por letra e sobrava espaço depois do nome). Vários autores vão
 * separados por vírgula; o campo escondido leva no formato do banco. O
 * visível não tem `name`, então `data-autosave` faz o formulário salvar
 * ao sair dele; Enter também salva (o formulário não tem botão de envio).
 */
function CreatorInput({ defaultValue }: { defaultValue: string | null }) {
  const [value, setValue] = useState(formatCreators(defaultValue));

  return (
    <span className="-mx-2 inline-grid max-w-full">
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre border border-transparent px-2 py-0.5"
      >
        {value || "Autor"}
      </span>

      <input type="hidden" name="creator" value={joinCreators(parseCreatorsText(value)) ?? ""} />

      <input
        type="text"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        data-autosave
        aria-label="Autores (separe por vírgula)"
        title="Vários autores: separe por vírgula"
        placeholder="Autor"
        required
        size={1}
        className="col-start-1 row-start-1 w-full min-w-0 border border-transparent bg-transparent px-2 py-0.5 text-contrast/70 outline-none transition-colors placeholder:text-contrast/35 hover:border-contrast/15 focus:border-interaction"
      />
    </span>
  );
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
  const { infoRef, height: coverHeight } = useCoverHeight();

  return (
    <header className="flex flex-col items-center gap-5 sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end sm:gap-8">
      <div
        data-tour="book-cover"
        style={coverHeight ? { height: coverHeight } : undefined}
        className="relative flex aspect-[7/10] w-32 flex-col shadow-hard sm:h-[200px] sm:w-auto"
      >
        <InputBookCover
          src={book.coverUrl ?? ""}
          alt={`Capa de ${book.title}`}
          onFileSelected={onCoverSelected}
          onRemove={() => removeBookCover(book.id)}
        />
      </div>

      <div ref={infoRef} className="flex w-full min-w-0 flex-col gap-2 max-sm:items-center sm:gap-3">
        <TitleInput defaultValue={book.title} />

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 max-sm:justify-center text-sm text-contrast/70 sm:text-[15px]">
          <CreatorInput defaultValue={book.creator} />

          <span aria-hidden="true">·</span>
          <span>{typeLabel[book.type]}</span>

          {book.rating ? (
            <>
              <span aria-hidden="true">·</span>
              <RatingDisplay rating={book.rating} />
            </>
          ) : null}

          <span className="inline-flex items-center gap-1.5 bg-secondary px-2 py-1 text-xs font-medium text-contrast">
            <span
              aria-hidden="true"
              className={`size-2 ${statusColor[book.status]}`}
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

        {shelvesSlot && (
          <div data-tour="book-organize" className="flex w-full min-w-0 flex-col gap-2 max-sm:items-center sm:gap-3">
            {shelvesSlot}
          </div>
        )}
      </div>
    </header>
  );
}
