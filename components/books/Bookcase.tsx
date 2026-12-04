"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Layers } from "lucide-react";

import {
  DEFAULT_COVER,
  statusColor,
  statusLabel,
  typeLabel,
} from "@/lib/books/labels";
import BookSpine from "@/components/books/BookSpine";
import ProgressLabel from "@/components/books/ProgressLabel";
import { getSpineLookForBook, type SpineBook } from "@/lib/books/spine";
import { formatVolumeNumber } from "@/lib/series/rules";
import { formatChapter, newChaptersLabel } from "@/lib/chapters/rules";
import type { ShelfSummary } from "@/lib/shelves/rules";
import { formatCreators } from "@/lib/books/creators";

type BookcaseProps = {
  books: SpineBook[];
  /*
   * Guarda a seleção em `?livro=`. Desligado na visão por prateleiras, onde
   * o mesmo livro aparece em várias estantes da página.
   */
  remember?: boolean;
  singleRow?: boolean;
  shelvesByBook?: Record<number, ShelfSummary[]>;
};

/*
 * Estante com lombadas. Clicar numa lombada a puxa para fora e mostra o
 * resumo do livro embaixo, com os atalhos para ler e editar.
 */
export default function Bookcase({
  books,
  remember = true,
  singleRow = false,
  shelvesByBook,
}: BookcaseProps) {
  /*
   * Abre com o último livro selecionado, guardado em `?livro=`; sem ele,
   * ou se o livro não está nesta página, nada vem selecionado. Lido no
   * navegador (não na página do servidor): ao voltar, o Next reaproveita a
   * página do cache, renderizada antes de o `?livro=` existir.
   */
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (!remember) return null;

    const remembered = searchParams.get("livro");

    return books.find((book) => String(book.id) === remembered)?.id ?? null;
  });

  /* Livro recém-desmarcado, que deve descer mesmo com o mouse em cima. */
  const [releasedId, setReleasedId] = useState<number | null>(null);

  const selected = books.find((book) => book.id === selectedId) ?? null;

  /*
   * Grava a seleção em `?livro=` (sem nova navegação), para voltar da
   * página do livro (ou recarregar) com o mesmo livro selecionado.
   */
  function rememberSelection(bookId: number | null) {
    if (!remember) return;

    const url = new URL(window.location.href);

    if (bookId === null) {
      url.searchParams.delete("livro");
    } else {
      url.searchParams.set("livro", String(bookId));
    }

    window.history.replaceState(null, "", url);
  }

  function toggle(bookId: number) {
    if (selectedId === bookId) {
      setSelectedId(null);
      setReleasedId(bookId);
      rememberSelection(null);
    } else {
      setSelectedId(bookId);
      setReleasedId(null);
      rememberSelection(bookId);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ul
        className={singleRow ? "bookcase bookcase-row" : "bookcase"}
        aria-label="Estante"
      >
        {books.map((book) => (
          <li key={book.id} className="bookcase-slot">
            <BookSpine
              book={book}
              look={getSpineLookForBook(book)}
              selected={book.id === selectedId}
              released={book.id === releasedId}
              onSelect={() => toggle(book.id)}
              onPointerLeave={() =>
                setReleasedId((current) =>
                  current === book.id ? null : current,
                )
              }
            />
          </li>
        ))}
      </ul>

      {selected ? (
        <SelectedBook book={selected} shelves={shelvesByBook?.[selected.id] ?? []} />
      ) : (
        !singleRow && (
          <p className="text-sm text-contrast/50">
            Clique numa lombada para ver o livro.
          </p>
        )
      )}
    </div>
  );
}

function SelectedBook({
  book,
  shelves,
}: {
  book: SpineBook;
  shelves: ShelfSummary[];
}) {
  const look = getSpineLookForBook(book);
  const progress = Math.round(book.percentage);

  return (
    <section
      aria-live="polite"
      aria-label={`Livro selecionado: ${book.title}`}
      className="grid grid-cols-[88px_minmax(0,1fr)] gap-5 bg-primary p-4 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-5"
    >
      <div className="relative aspect-[7/10] w-full">
        <Image
          src={book.coverUrl ?? DEFAULT_COVER}
          alt={`Capa do livro ${book.title}`}
          fill
          sizes="120px"
          className="object-cover shadow-[0_14px_22px_-12px_rgb(0_0_0/0.8)]"
        />
      </div>

      <div className="min-w-0">
        <h2 className="title-shelf truncate text-3xl sm:text-4xl" title={book.title}>
          {book.title}
        </h2>

        <p className="mt-1 truncate text-contrast/60">
          {formatCreators(book.creator) || "Autor desconhecido"}
        </p>

        {book.seriesId && (
          <Link
            href={`/library/series/${book.seriesId}`}
            title="Abrir a série (lá você edita nome, autor, tipo e total)"
            className="mt-3 inline-flex max-w-full items-center gap-2 bg-darkest/50 px-3 py-1.5 text-sm transition-colors hover:bg-secondary"
          >
            <Layers size={15} aria-hidden="true" className="shrink-0 text-contrast/60" />
            <span className="truncate">
              <span className="text-contrast/60">Série </span>
              {book.seriesName ?? "ver série"}
              {book.volumeNumber != null && (
                <span className="text-contrast/60">
                  {" "}
                  · vol. {formatVolumeNumber(book.volumeNumber)}
                </span>
              )}
            </span>
          </Link>
        )}

        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-3 text-sm">
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
              Status
            </dt>
            <dd className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`size-2 rounded-full ${statusColor[book.status]}`}
              />
              {statusLabel[book.status]}
            </dd>
          </div>

          <div>
            <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
              Tipo
            </dt>
            <dd>{typeLabel[book.type]}</dd>
          </div>

          {look.pages && (
            <div>
              <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
                Páginas
              </dt>
              <dd className="tabular-nums">≈ {look.pages}</dd>
            </div>
          )}

          <div>
            <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
              Progresso
            </dt>
            <dd>
              {book.chapter !== null ? (
                <span className="tabular-nums">
                  cap. {formatChapter(book.chapter)}
                  {book.newChapters > 0 && ` · ${newChaptersLabel(book.newChapters)}`}
                </span>
              ) : (
                <ProgressLabel percentage={progress} pages={book.readPages} />
              )}
            </dd>
          </div>

          {!book.seriesId && (
            <div>
              <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
                Série
              </dt>
              <dd>
                <Link
                  href={`/library/${book.id}?serie=abrir`}
                  className="text-contrast/50 underline decoration-contrast/30 underline-offset-4 transition-colors hover:text-contrast hover:decoration-contrast"
                >
                  Pôr numa série
                </Link>
              </dd>
            </div>
          )}

          {shelves.length > 0 && (
            <div>
              <dt className="text-[11px] uppercase tracking-widest text-contrast/40">
                Prateleiras
              </dt>
              <dd className="flex flex-wrap gap-x-3 gap-y-1">
                {shelves.map((shelf) => (
                  <span key={shelf.id} className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2"
                      style={{ background: shelf.color }}
                    />
                    {shelf.name}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </div>

      <div className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:flex-col">
        {book.hasFile && (
          <Link
            href={`/read/${book.id}`}
            className="btn-shelf bg-danger text-primary hover:bg-contrast"
          >
            {book.status === "READING" ? "Continuar lendo" : "Ler agora"}
          </Link>
        )}

        <Link
          href={`/library/${book.id}`}
          className="btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
        >
          Ver detalhes
        </Link>
      </div>
    </section>
  );
}
