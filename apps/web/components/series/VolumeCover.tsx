import Image from "next/image";

import type { ReadingStatus } from "@rainbound/db/enums";
import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

/*
 * Capa de um volume nas grades de série (página da série na estante e no
 * Explorar): o número no canto de baixo e, se `status`, a bolinha dele no
 * de cima. Sobe um pouco no hover do link em volta (classe `group`).
 */
export default function VolumeCover({
  coverUrl,
  volumeNumber,
  status = null,
}: {
  coverUrl: string | null;
  volumeNumber: number | null;
  status?: ReadingStatus | null;
}) {
  return (
    <span className="relative block aspect-[7/10] w-full shadow-[0_12px_18px_-12px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1">
      <Image
        src={coverUrl ?? DEFAULT_COVER}
        alt=""
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 20vw, 10vw"
        className="object-cover"
      />
      {volumeNumber !== null && (
        <span className="absolute bottom-0 left-0 bg-darkest/80 px-2 py-0.5 font-display text-2xl font-extrabold leading-tight text-contrast">
          {formatVolumeNumber(volumeNumber)}
        </span>
      )}
      {status && (
        <span
          aria-hidden="true"
          className={`absolute right-1.5 top-1.5 size-2.5 rounded-full ring-2 ring-darkest/70 ${statusColor[status]}`}
        />
      )}
    </span>
  );
}
