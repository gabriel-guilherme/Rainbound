import Link from "next/link";

import StarRating from "@/components/books/StarRating";
import VolumeCover from "@/components/series/VolumeCover";
import type { ActivityBookDetail } from "@rainbound/core/reading/activityFormat";
import { workHref } from "@rainbound/core/works/rules";

/* Para onde leva o volume: a página dele (dono) ou a obra no Explorar (os outros). */
function volumeHref(volume: ActivityBookDetail, isMine: boolean) {
  if (isMine) return `/library/${volume.id}`;

  return volume.workId ? workHref(volume.workId) : null;
}

/*
 * Volumes de um grupo na página da atividade (ActivityDetail): a capa com
 * o número (VolumeCover), o título só sem número e a nota.
 */
export default function ActivityVolumeGrid({ volumes, isMine }: { volumes: ActivityBookDetail[]; isMine: boolean }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xs uppercase tracking-widest text-contrast/55">Volumes</h2>
      <ol className="grid grid-cols-5 gap-3 sm:grid-cols-8 lg:grid-cols-4">
        {volumes.map((volume) => {
          const href = volumeHref(volume, isMine);
          const card = (
            <>
              <VolumeCover coverUrl={volume.coverUrl} volumeNumber={volume.volumeNumber} />
              {volume.volumeNumber === null && (
                <span className="mt-1.5 block truncate text-[11px] text-contrast/75">{volume.title}</span>
              )}
              {volume.rating ? (
                <StarRating value={volume.rating} label={`Nota ${Math.round(volume.rating)} de 5`} />
              ) : null}
            </>
          );

          return (
            <li key={volume.id}>
              {href ? (
                <Link href={href} aria-label={volume.title} className="group block">
                  {card}
                </Link>
              ) : (
                <div className="group">{card}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
