import BookQuickLink from "@/components/books/BookQuickLink";
import SeriesVolumeGrid from "@/components/series/SeriesVolumeGrid";
import VolumeCover from "@/components/series/VolumeCover";
import type { ContentType } from "@rainbound/db/enums";
import { statusLabel } from "@rainbound/core/books/labels";
import { formatAverage, plural, seriesHref } from "@rainbound/core/works/rules";
import type { ExploreSeriesVolume } from "@rainbound/core/works/server/seriesPage";

import VolumeQuickLink from "./VolumeQuickLink";

/*
 * Página da série no Explorar: os volumes que alguém tem, na mesma grade
 * paginada e com a mesma capa da série na estante (SeriesVolumeGrid,
 * VolumeCover), com leitores e nota de cada um. Clicar abre a janela
 * rápida: a do livro de quem vê, se ele tem o volume (com a bolinha do
 * status), ou a do volume, com "Quero ler" e "Adicionar a uma série sua"
 * (para o visitante, "Quero ler" leva ao login).
 */
export default function SeriesVolumes({
  seriesId,
  volumes,
  series,
  myTypeSeries,
  guest = false,
}: {
  seriesId: number;
  volumes: ExploreSeriesVolume[];
  series: { name: string; type: ContentType };
  myTypeSeries: { id: number; name: string; linked: boolean }[];
  guest?: boolean;
}) {
  if (volumes.length === 0) return null;

  return (
    <section aria-labelledby="volumes" className="flex flex-col gap-4">
      <SeriesVolumeGrid
        heading={
          <h2 id="volumes" className="title-shelf text-3xl text-contrast">
            Volumes
          </h2>
        }
        basePath={seriesHref(seriesId)}
        items={volumes.map((volume) => {
          const content = (
            <>
              <VolumeCover
                coverUrl={volume.coverUrl}
                volumeNumber={volume.volumeNumber}
                status={volume.mine?.status ?? null}
              />
              <span className="truncate text-xs text-contrast/75">
                {volume.mine ? `${statusLabel[volume.mine.status]} · ` : ""}
                {plural(volume.readers, "leitor", "leitores")}
                {volume.average !== null && (
                  <>
                    {" · "}
                    <span className="text-danger">★</span> {formatAverage(volume.average)}
                  </>
                )}
              </span>
            </>
          );

          return {
            key: String(volume.id),
            content: volume.mine ? (
              <BookQuickLink
                bookId={volume.mine.id}
                isOwner
                aria-label={`${volume.title}, ${statusLabel[volume.mine.status]}`}
                className="group flex flex-col gap-1.5"
              >
                {content}
              </BookQuickLink>
            ) : (
              <VolumeQuickLink
                volume={volume}
                series={series}
                myTypeSeries={myTypeSeries}
                guest={guest}
                className="group flex w-full flex-col gap-1.5"
              >
                {content}
              </VolumeQuickLink>
            ),
          };
        })}
      />
    </section>
  );
}
