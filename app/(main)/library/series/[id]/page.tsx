import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";

import BookQuickLink from "@/components/books/BookQuickLink";
import Pagination from "@/components/library/Pagination";
import DeleteSeriesDialog from "@/components/series/DeleteSeriesDialog";
import SeriesHeaderFields from "@/components/series/SeriesHeaderFields";
import { ReadingStatus } from "@/generated/prisma/enums";
import { DEFAULT_COVER, statusColor, statusLabel } from "@/lib/books/labels";
import { requireApprovedUser } from "@/lib/auth/session";
import { parsePageParam } from "@/lib/books/library";
import { formatVolumeNumber } from "@/lib/series/rules";
import { getSeriesForOwner } from "@/lib/series/server";

export const metadata: Metadata = { title: "Série" };

const SERIES_PAGE_SIZE = 10;

/*
 * Página da série (/library/series/[id]): os volumes em ordem, os que
 * faltam até o total, o progresso e o próximo para ler. Só do dono.
 */
export default async function SeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id: userId } = await requireApprovedUser();
  const series = await getSeriesForOwner(userId, Number((await params).id));

  if (!series) notFound();

  const owned = series.volumes.length;
  const base = series.totalVolumes ?? owned;
  const readPercent = base ? Math.round((series.read / base) * 100) : 0;
  const readingPercent = base ? Math.round((series.reading / base) * 100) : 0;
  const addHref = `/library/new?modo=serie&serie=${series.id}`;
  const next = series.next;

  /*
   * Volumes e espaços que faltam numa ordem só (1, 2, [3], 4...); livros
   * da série sem número vão no fim.
   */
  type Slot =
    | { kind: "book"; book: (typeof series.volumes)[number] }
    | { kind: "missing"; volume: number };
  const allSlots: Slot[] = [
    ...series.volumes.map((book) => ({ kind: "book" as const, book })),
    ...series.missing.map((volume) => ({ kind: "missing" as const, volume })),
  ].sort((a, b) => slotOrder(a) - slotOrder(b));

  const totalPages = Math.max(1, Math.ceil(allSlots.length / SERIES_PAGE_SIZE));
  const page = Math.min(parsePageParam((await searchParams).page), totalPages);
  const slots = allSlots.slice((page - 1) * SERIES_PAGE_SIZE, page * SERIES_PAGE_SIZE);

  function slotOrder(slot: Slot) {
    if (slot.kind === "missing") return slot.volume;
    return slot.book.volumeNumber ?? Number.POSITIVE_INFINITY;
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pb-20 pt-32 sm:px-6 lg:px-10">
      <Link
        href="/library"
        className="inline-flex w-fit items-center gap-2 text-sm uppercase tracking-widest text-contrast/60 transition-colors hover:text-danger"
      >
        <ArrowLeft size={20} aria-hidden="true" />
        Biblioteca
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <SeriesHeaderFields
          series={{
            id: series.id,
            name: series.name,
            creator: series.creator,
            type: series.type,
            totalVolumes: series.totalVolumes,
          }}
        />

        {/* Celular: o botão principal na largura toda e os outros dois lado a lado. */}
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          {next && (
            <Link
              href={next.hasFile ? `/read/${next.id}` : `/library/${next.id}`}
              className="btn-shelf col-span-2 bg-danger text-primary hover:bg-contrast"
            >
              {next.status === ReadingStatus.READING ? "Continuar" : "Começar"}
              {next.volumeNumber != null && `: vol. ${formatVolumeNumber(next.volumeNumber)}`}
            </Link>
          )}
          <Link href={addHref} className="btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary">
            Adicionar volumes
          </Link>
          <DeleteSeriesDialog
            seriesId={series.id}
            name={series.name}
            volumeCount={owned}
            fileCount={series.volumes.filter((book) => book.hasFile).length}
          />
        </div>
      </div>

      <section aria-label="Progresso da série" className="flex flex-wrap items-center gap-x-10 gap-y-4 bg-primary px-5 py-4">
        <div className="flex min-w-60 flex-1 flex-col gap-2">
          <div className="flex justify-between text-sm">
            <span>
              <strong className="tabular-nums">{series.read}</strong> de {base} lidos
            </span>
            <span className="tabular-nums text-contrast/70">{readPercent}%</span>
          </div>
          <div className="flex h-2 bg-darkest">
            <span className="bg-status-read" style={{ width: `${readPercent}%` }} />
            <span className="bg-status-reading" style={{ width: `${readingPercent}%` }} />
          </div>
        </div>

        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="text-[11px] uppercase tracking-widest text-contrast/60">Na estante</dt>
            <dd className="tabular-nums">{owned} {owned === 1 ? "volume" : "volumes"}</dd>
          </div>
          {series.missing.length > 0 && (
            <div>
              <dt className="text-[11px] uppercase tracking-widest text-contrast/60">Faltam</dt>
              <dd className="tabular-nums">{series.missing.length}</dd>
            </div>
          )}
        </dl>
      </section>

      <section aria-labelledby="series-volumes" className="flex flex-col gap-4">
        <h2 id="series-volumes" className="title-shelf text-4xl text-contrast">
          Volumes
        </h2>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-5 lg:grid-cols-10">
          {slots.map((slot) => {
            if (slot.kind === "missing") {
              const volume = slot.volume;

              return (
                <li key={`missing-${volume}`}>
                  <Link
                    href={addHref}
                    aria-label={`Adicionar o volume ${volume}`}
                    className="flex flex-col gap-1.5 text-contrast/50 transition-colors hover:text-contrast"
                  >
                    <span className="flex aspect-[7/10] w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-contrast/20">
                      <span className="font-display text-3xl font-extrabold">{volume}</span>
                      <Plus size={18} aria-hidden="true" />
                    </span>
                    <span className="text-xs">Não cadastrado</span>
                  </Link>
                </li>
              );
            }

            const book = slot.book;

            return (
              <li key={book.id}>
                <BookQuickLink
                  bookId={book.id}
                  isOwner
                  aria-label={`${book.title}, ${statusLabel[book.status]}`}
                  className="group flex flex-col gap-1.5"
                >
                  <span className="relative block aspect-[7/10] w-full shadow-[0_12px_18px_-12px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1">
                    <Image
                      src={book.coverUrl ?? DEFAULT_COVER}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 20vw, 10vw"
                      className="object-cover"
                    />
                    {book.volumeNumber != null && (
                      <span className="absolute bottom-0 left-0 bg-darkest/80 px-2 py-0.5 font-display text-2xl font-extrabold leading-tight text-contrast">
                        {formatVolumeNumber(book.volumeNumber)}
                      </span>
                    )}
                    <span
                      aria-hidden="true"
                      className={`absolute right-1.5 top-1.5 size-2.5 rounded-full ring-2 ring-darkest/70 ${statusColor[book.status]}`}
                    />
                  </span>
                  <span className="text-xs text-contrast/75">
                    {statusLabel[book.status]}
                    {book.status === ReadingStatus.READING && ` · ${Math.round(book.percentage)}%`}
                  </span>
                </BookQuickLink>
              </li>
            );
          })}
        </ul>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={allSlots.length}
          pageSize={SERIES_PAGE_SIZE}
          hrefFor={(target) => `/library/series/${series.id}${target > 1 ? `?page=${target}` : ""}`}
          label="Páginas dos volumes"
        />
      </section>
    </div>
  );
}
