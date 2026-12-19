import type { Metadata } from "next";
import Link from "next/link";

import BackLink from "@/components/common/BackLink";
import BookQuickLink from "@/components/books/BookQuickLink";
import SpineColorPicker from "@/components/books/SpineColorPicker";
import AddVolumesButton from "@/components/series/AddVolumesButton";
import DeleteSeriesDialog from "@/components/series/DeleteSeriesDialog";
import MissingVolumeSlot from "@/components/series/MissingVolumeSlot";
import SeriesVolumeGrid from "@/components/series/SeriesVolumeGrid";
import VolumeCover from "@/components/series/VolumeCover";
import SeriesHeaderFields from "@/components/series/SeriesHeaderFields";
import VolumeCoversButton from "@/components/series/VolumeCoversButton";
import { ReadingStatus } from "@rainbound/db/enums";
import { statusLabel } from "@rainbound/core/books/labels";
import { buildLibraryHref, SERIES_SHELF_PARAM } from "@rainbound/core/books/library";
import { getSpineLook } from "@rainbound/core/books/spine";
import { requireApprovedUser } from "@/lib/auth/session";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { getSeriesForOwner } from "@rainbound/core/series/server/series";

import { apiPageData } from "@/lib/api/server";

export const metadata: Metadata = { title: "Série" };

/*
 * Página da série (/library/series/[id]): os volumes em ordem, os que
 * faltam até o total, o progresso e o próximo para ler. Só do dono.
 */
export default async function SeriesPage({ params }: { params: Promise<{ id: string }> }) {
  await requireApprovedUser();
  const series = await apiPageData<NonNullable<Awaited<ReturnType<typeof getSeriesForOwner>>>>(
    `/v1/series/${Number((await params).id) || 0}`,
  );

  const owned = series.volumes.length;
  const base = series.totalVolumes ?? owned + series.missing.length;
  const readPercent = base ? Math.round((series.read / base) * 100) : 0;
  const readingPercent = base ? Math.round((series.reading / base) * 100) : 0;
  const addHref = `/library/new?modo=serie&serie=${series.id}`;
  const next = series.next;
  const taken = series.volumes.flatMap((book) => (book.volumeNumber === null ? [] : [book.volumeNumber]));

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

  function slotOrder(slot: Slot) {
    if (slot.kind === "missing") return slot.volume;
    return slot.book.volumeNumber ?? Number.POSITIVE_INFINITY;
  }

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 pb-20 pt-32 sm:px-6 lg:px-10">
      <BackLink href={buildLibraryHref({ tipo: SERIES_SHELF_PARAM })}>Séries</BackLink>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-3">
          <SeriesHeaderFields
            series={{
              id: series.id,
              name: series.name,
              creator: series.creator,
              type: series.type,
              totalVolumes: series.totalVolumes,
            }}
          />
          {/* A cor vale para as lombadas de todos os volumes. */}
          <SpineColorPicker
            target={{ kind: "series", id: series.id }}
            initialColor={series.spineColor}
            autoBackground={getSpineLook(`series-${series.id}`, series.type, null).background}
          />
        </div>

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
          <AddVolumesButton seriesId={series.id} seriesName={series.name} taken={taken} addHref={addHref} />
          <VolumeCoversButton
            seriesId={series.id}
            seriesName={series.name}
            type={series.type}
            targets={series.coverTargets}
          />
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
            <span className="flex w-full bar-grow">
              <span className="bg-status-read" style={{ width: `${readPercent}%` }} />
              <span className="bg-status-reading" style={{ width: `${readingPercent}%` }} />
            </span>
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
        <SeriesVolumeGrid
          heading={
            <h2 id="series-volumes" className="title-shelf text-4xl text-contrast">
              Volumes
            </h2>
          }
          basePath={`/library/series/${series.id}`}
          items={allSlots.map((slot) => {
            if (slot.kind === "missing") {
              const volume = slot.volume;

              return {
                key: `missing-${volume}`,
                content: (
                  <MissingVolumeSlot
                    volume={volume}
                    seriesId={series.id}
                    seriesName={series.name}
                    taken={taken}
                    addHref={addHref}
                  />
                ),
              };
            }

            const book = slot.book;

            return {
              key: String(book.id),
              content: (
                <BookQuickLink
                  bookId={book.id}
                  isOwner
                  aria-label={`${book.title}, ${statusLabel[book.status]}`}
                  className="group flex flex-col gap-1.5"
                >
                  <VolumeCover coverUrl={book.coverUrl} volumeNumber={book.volumeNumber} status={book.status} />
                  <span className="text-xs text-contrast/75">
                    {statusLabel[book.status]}
                    {book.status === ReadingStatus.READING && ` · ${Math.round(book.percentage)}%`}
                  </span>
                </BookQuickLink>
              ),
            };
          })}
        />
      </section>
    </div>
  );
}
