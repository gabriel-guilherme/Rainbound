import Image from "next/image";
import Link from "next/link";
import { Layers } from "lucide-react";

import {
  DEFAULT_COVER,
  statusLabel,
  typeLabel,
} from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import ProgressLabel from "@/components/books/ProgressLabel";
import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import { formatChapter, newChaptersLabel } from "@rainbound/core/chapters/rules";
import type { ShelfSummary } from "@rainbound/core/shelves/rules";
import { formatCreators } from "@rainbound/core/books/creators";

/*
 * Resumo do livro escolhido na estante (Bookcase): capa, título, autor,
 * série, status, tipo, páginas, progresso, prateleiras e os atalhos para
 * ler e ver os detalhes.
 */
export default function SelectedBookSummary({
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
      className="grid grid-cols-[72px_minmax(0,1fr)] gap-4 bg-primary p-4 sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-5"
    >
      <div className="relative aspect-[7/10] w-full">
        <Image
          src={book.coverUrl ?? DEFAULT_COVER}
          alt={`Capa do livro ${book.title}`}
          fill
          sizes="120px"
          className="object-cover shadow-cover"
        />
      </div>

      <div className="min-w-0">
        <h2 className="title-shelf line-clamp-2 break-words text-2xl sm:line-clamp-1 sm:text-4xl" title={book.title}>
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

      <div className="col-span-2 flex gap-2 *:flex-1 sm:col-span-1 sm:flex-col sm:*:flex-none">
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
          className="btn-shelf btn-outline"
        >
          Ver detalhes
        </Link>
      </div>
    </section>
  );
}
