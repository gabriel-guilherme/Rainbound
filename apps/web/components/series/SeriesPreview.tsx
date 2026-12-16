import BookSpine from "@/components/books/BookSpine";
import { labelClass } from "@/components/common/fieldStyles";
import type { ReadingStatus } from "@rainbound/db/enums";
import { statusLabel } from "@rainbound/core/books/labels";
import type { getSpineLook } from "@rainbound/core/books/spine";
import { type StatusBand, statusForVolume } from "@rainbound/core/series/batch";
import { volumeTitle } from "@rainbound/core/series/titles";

const PREVIEW_LIMIT = 24;

type SeriesPreviewProps = {
  name: string;
  creator: string;
  titlePattern: string;
  volumeNames: Record<string, string>;
  volumes: number[];
  bands: StatusBand[];
  counts: Record<ReadingStatus, number>;
  look: ReturnType<typeof getSpineLook>;
};

/* Prévia do cadastro em lote: as lombadas dos volumes na estante e a contagem por status. */
export default function SeriesPreview({ name, creator, titlePattern, volumeNames, volumes, bands, counts, look }: SeriesPreviewProps) {
  return (
    <aside aria-label="Prévia na estante" className="flex flex-col gap-3 self-start bg-primary p-5 lg:sticky lg:top-32">
      <p className={labelClass}>Prévia</p>
      <p className="title-shelf break-words text-3xl text-contrast">{name}</p>
      <p className="text-xs text-contrast/70">
        {volumes.length} {volumes.length === 1 ? "volume" : "volumes"}
        {(Object.keys(counts) as ReadingStatus[])
          .filter((status) => counts[status] > 0)
          .map((status) => ` · ${counts[status]} ${statusLabel[status].toLowerCase()}`)
          .join("")}
      </p>

      <ul
        aria-label="Lombadas da série"
        className="scrollbar-none flex items-end gap-[3px] overflow-x-auto card-plank pt-5 [zoom:0.7]"
      >
        {volumes.slice(0, PREVIEW_LIMIT).map((volume) => (
          <li key={volume} className="shrink-0">
            <BookSpine
              book={{
                title: volumeTitle(titlePattern, name, volume, volumeNames[String(volume)]),
                creator: creator || null,
                status: statusForVolume(bands, volume),
                percentage: 0,
                volumeNumber: volume,
              }}
              look={look}
            />
          </li>
        ))}
        {volumes.length > PREVIEW_LIMIT && (
          <li className="shrink-0 self-center px-3 text-xl text-contrast/70">+{volumes.length - PREVIEW_LIMIT}</li>
        )}
      </ul>
    </aside>
  );
}
