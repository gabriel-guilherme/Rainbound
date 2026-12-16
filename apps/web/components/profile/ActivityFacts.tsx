import Link from "next/link";
import type { ReactNode } from "react";

import StarRating from "@/components/books/StarRating";
import { typeLabel } from "@rainbound/core/books/labels";
import { activitySeriesHref, type ActivityBookDetail, type ActivityEvent } from "@rainbound/core/reading/activityFormat";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

function Chip({ children }: { children: ReactNode }) {
  return <span className="bg-secondary px-2.5 py-1 text-xs font-medium text-contrast">{children}</span>;
}

/*
 * Dados da atividade na página dela (ActivityDetail): etiquetas (tipo,
 * páginas, série com o volume, "completou a série" e a nota) e, num
 * livro, quando começou e terminou.
 */
export default function ActivityFacts({
  event,
  book,
  isMine,
}: {
  event: ActivityEvent;
  /* O livro da atividade (ou o primeiro volume do grupo). */
  book: ActivityBookDetail | undefined;
  isMine: boolean;
}) {
  const single = event.kind === "started" || event.kind === "finished";
  const completes = (event.kind === "finished" || event.kind === "volumes") && event.completesSeries;
  const seriesHref = single && event.series ? activitySeriesHref(event.series, isMine) : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {book && <Chip>{typeLabel[book.type]}</Chip>}
        {single && book?.pageCount && <Chip>{book.pageCount} páginas</Chip>}
        {single && event.series && (
          <Chip>
            {seriesHref ? (
              <Link href={seriesHref} className="hover:text-danger">
                {event.series.name}
              </Link>
            ) : (
              event.series.name
            )}
            {event.volumeNumber !== null && `, vol. ${formatVolumeNumber(event.volumeNumber)}`}
          </Chip>
        )}
        {completes && (
          <span className="bg-interaction/15 px-2.5 py-1 text-xs font-semibold text-interaction">Completou a série</span>
        )}
        {event.kind === "finished" && event.rating ? (
          <StarRating value={event.rating} label={`Nota ${Math.round(event.rating)} de 5`} />
        ) : null}
      </div>

      {single && book && (book.startedOn || book.finishedOn) && (
        <dl className="grid grid-cols-2 gap-4 border-y border-contrast/10 py-3 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-widest text-contrast/55">Começou</dt>
            <dd className="mt-1 text-contrast">{book.startedOn ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-widest text-contrast/55">Terminou</dt>
            <dd className="mt-1 text-contrast">{book.finishedOn ?? "—"}</dd>
          </div>
        </dl>
      )}
    </>
  );
}
