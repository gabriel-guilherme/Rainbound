"use client";

import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";

import { getBookQuickView } from "@/app/(main)/library/actions";
import { DEFAULT_COVER, statusLabel, typeLabel } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import type { BookQuickView as BookQuickViewData } from "@rainbound/core/books/contracts";
import { readUrlLabel } from "@rainbound/core/books/readUrl";
import { formatReadPages } from "@rainbound/core/books/pages";

import CoverZoom from "./CoverZoom";
import QuickViewDialog from "./QuickViewDialog";
import StarRating from "./StarRating";
import SessionToggle from "@/components/reading-session/SessionToggle";
import { formatCreators } from "@rainbound/core/books/creators";

type BookQuickViewProps = {
  bookId: number;
  isOwner: boolean;
  onClose: () => void;
};

type LoadState = { kind: "loading" } | { kind: "error" } | { kind: "ready"; book: BookQuickViewData };

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/*
 * Janela rápida de um livro: capa, status, progresso, datas, prateleiras
 * e notas, com atalhos para o leitor e a página do livro (só para o dono;
 * quem visita o perfil vê as informações, sem notas nem ações). A moldura
 * (dialog, portal, fechar) é a QuickViewDialog.
 */
export default function BookQuickView({ bookId, isOwner, onClose }: BookQuickViewProps) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    let active = true;

    getBookQuickView(bookId)
      .then((book) => {
        if (active) setState(book ? { kind: "ready", book } : { kind: "error" });
      })
      .catch(() => {
        if (active) setState({ kind: "error" });
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  return (
    <QuickViewDialog
      label={state.kind === "ready" ? state.book.title : "Detalhes do livro"}
      busy={state.kind === "loading"}
      onClose={onClose}
    >
      {state.kind === "loading" && <QuickViewSkeleton />}

      {state.kind === "error" && (
        <p className="px-5 py-10 text-sm text-contrast/70">
          Não foi possível carregar este livro.{" "}
          {isOwner && (
            <Link href={`/library/${bookId}`} className="text-interaction underline-offset-4 hover:underline">
              Abrir a página do livro
            </Link>
          )}
        </p>
      )}

      {state.kind === "ready" && <QuickViewContent book={state.book} />}
    </QuickViewDialog>
  );
}

function QuickViewContent({ book }: { book: BookQuickViewData }) {
  const progress = Math.round(Math.min(Math.max(book.percentage, 0), 100));
  const showProgress = book.status !== "WANT_TO_READ" || progress > 0;

  const dates = [
    book.startedAt && `Começou em ${dateFormatter.format(book.startedAt)}`,
    book.finishedAt && `Terminou em ${dateFormatter.format(book.finishedAt)}`,
    `Adicionado em ${dateFormatter.format(book.createdAt)}`,
  ].filter(Boolean);

  return (
    <>
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto scrollbar-thin px-4 pb-5 pt-5 sm:px-5">
        <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-5">
          <CoverZoom src={book.coverUrl ?? DEFAULT_COVER} title={book.title} />

          <div className="flex min-w-0 flex-col gap-3 pr-8">
            <div>
              <h2 className="title-shelf text-3xl break-words sm:text-4xl">{book.title}</h2>
              {book.creator && <p className="mt-1 text-sm text-contrast/70">{formatCreators(book.creator)}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 bg-secondary px-2 py-1 font-medium">
                <span aria-hidden="true" className={`size-2 rounded-full ${statusColor[book.status]}`} />
                {statusLabel[book.status]}
              </span>
              <span className="bg-darkest/50 px-2 py-1 text-contrast/70">
                {typeLabel[book.type]}
                {book.format ? ` · ${book.format}` : " · sem arquivo"}
              </span>
              {book.rating && <StarRating value={book.rating} label={`Nota ${Math.round(book.rating)} de 5`} />}
            </div>

            {showProgress && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3 text-xs text-contrast/70">
                  <span>{book.readPages ? formatReadPages(book.readPages) : "Progresso"}</span>
                  <span className="tabular-nums text-contrast">{progress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progresso de leitura"
                  className="h-1.5 bg-contrast/15"
                >
                  <div className="h-full bg-danger bar-grow" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            <p className="text-xs text-contrast/55">{dates.join(" · ")}</p>
          </div>
        </div>

        {book.shelves.length > 0 && (
          <section aria-label="Prateleiras" className="flex flex-wrap gap-2">
            {book.shelves.map((shelf) => (
              <Link
                key={shelf.id}
                href={`/library?prateleira=${shelf.id}`}
                className="inline-flex items-center gap-2 bg-darkest/50 px-2.5 py-1.5 text-xs transition-colors hover:bg-secondary"
              >
                <span aria-hidden="true" className="size-2.5" style={{ background: shelf.color }} />
                {shelf.name}
              </Link>
            ))}
          </section>
        )}

        {book.description && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium uppercase tracking-widest text-contrast/55">Sinopse</h3>
            <p className="line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-contrast/80">
              {book.description}
            </p>
          </section>
        )}

        {book.notes.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-xs font-medium uppercase tracking-widest text-contrast/55">Suas notas</h3>
            <ul className="flex flex-col gap-2.5">
              {book.notes.map((note) => (
                <li key={note.id} className="border-l-2 border-danger/60 pl-3">
                  {note.location && <p className="text-xs text-contrast/55">{note.location}</p>}
                  <p className="line-clamp-3 whitespace-pre-line font-reading text-[15px] italic leading-relaxed text-contrast/80">
                    {note.text}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {book.isOwner && <QuickViewActions book={book} />}
    </>
  );
}

function QuickViewActions({ book }: { book: BookQuickViewData }) {
  return (
    <div className="flex flex-col gap-3 border-t border-contrast/10 px-4 py-3 sm:px-5">
      {!book.hasFile && <SessionToggle />}

      <div className="flex flex-wrap gap-2">
        {book.hasFile ? (
          <Link href={`/read/${book.id}`} className="btn-shelf bg-danger text-primary hover:bg-contrast max-sm:flex-1">
            <BookOpen size={18} aria-hidden="true" />
            {readLabel(book)}
          </Link>
        ) : (
          <>
            {book.readUrl && (
              <a
                href={book.readUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-shelf bg-danger text-primary hover:bg-contrast max-sm:flex-1"
              >
                <ExternalLink size={18} aria-hidden="true" />
                {readUrlLabel(book.readUrl)}
              </a>
            )}
            <Link
              href={`/library/${book.id}?aba=leitura`}
              className={`btn-shelf max-sm:flex-1 ${
                book.readUrl
                  ? "btn-outline"
                  : "bg-danger text-primary hover:bg-contrast"
              }`}
            >
              Registrar leitura
            </Link>
          </>
        )}

        <Link
          href={`/library/${book.id}`}
          className="btn-shelf btn-outline max-sm:flex-1"
        >
          Ver página do livro
        </Link>
      </div>
    </div>
  );
}

function readLabel(book: BookQuickViewData) {
  if (book.status === "WANT_TO_READ" && book.percentage === 0) return "Começar";
  if (book.status === "READ") return "Ler de novo";

  return "Continuar lendo";
}

function QuickViewSkeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse grid-cols-[96px_minmax(0,1fr)] gap-4 px-4 py-5 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-5 sm:px-5">
      <span className="aspect-[7/10] w-full bg-contrast/10" />
      <span className="flex flex-col gap-3 pr-8">
        <span className="h-8 w-3/4 bg-contrast/10" />
        <span className="h-4 w-1/3 bg-contrast/10" />
        <span className="h-6 w-1/2 bg-contrast/10" />
        <span className="h-2 w-full bg-contrast/10" />
      </span>
    </div>
  );
}
