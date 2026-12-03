import Image from "next/image";
import Link from "next/link";

import { DEFAULT_COVER, statusColor, statusLabel } from "@/lib/books/labels";
import { formatVolumeNumber } from "@/lib/series/rules";
import { formatAverage, plural } from "@/lib/works/rules";
import type { ExploreSeriesVolume } from "@/lib/works/seriesPage";

/*
 * Página da série: os volumes que alguém tem, com leitores e nota de
 * cada um. Os que quem vê tem abrem o exemplar dela, com o selo de status.
 */
export default function SeriesVolumes({ volumes }: { volumes: ExploreSeriesVolume[] }) {
  if (volumes.length === 0) return null;

  return (
    <section aria-labelledby="volumes" className="flex flex-col gap-4">
      <h2 id="volumes" className="title-shelf text-3xl text-contrast">
        Volumes
      </h2>

      <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 lg:grid-cols-8">
        {volumes.map((volume) => {
          const cover = (
            <span className="relative block aspect-[7/10] w-full">
              <Image
                src={volume.coverUrl || DEFAULT_COVER}
                alt=""
                fill
                sizes="(max-width: 640px) 30vw, (max-width: 1024px) 18vw, 140px"
                className="object-cover shadow-[0_12px_18px_-10px_rgb(0_0_0/0.8)]"
              />
              {volume.mine && (
                <span className="pointer-events-none absolute right-1.5 top-1.5 inline-flex items-center gap-1 bg-darkest/85 px-1.5 py-0.5 text-[0.65rem] font-medium text-contrast">
                  <span aria-hidden="true" className={`size-1.5 rounded-full ${statusColor[volume.mine.status]}`} />
                  {statusLabel[volume.mine.status]}
                </span>
              )}
            </span>
          );

          return (
            <li key={volume.id} className="flex min-w-0 flex-col gap-1.5">
              {volume.mine ? (
                <Link href={`/library/${volume.mine.id}`} aria-label={`Abrir ${volume.title} na sua estante`}>
                  {cover}
                </Link>
              ) : (
                cover
              )}
              <p className="truncate text-xs font-semibold text-contrast" title={volume.title}>
                {volume.volumeNumber !== null ? `Vol. ${formatVolumeNumber(volume.volumeNumber)}` : volume.title}
              </p>
              <p className="truncate text-[0.7rem] text-contrast/70">
                {plural(volume.readers, "leitor", "leitores")}
                {volume.average !== null && (
                  <>
                    {" · "}
                    <span className="text-danger">★</span> {formatAverage(volume.average)}
                  </>
                )}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
