import Link from "next/link";
import type { CSSProperties } from "react";

import SeriesCard, { seriesCardDelay } from "@/components/series/SeriesCard";
import type { SeriesSummary as SeriesShelfItem } from "@rainbound/core/series/contracts";

/*
 * O conteúdo da aba Séries: os cartões das séries da página ou, sem
 * nenhuma, o aviso (sem séries ainda, ou nenhuma com os filtros, com o
 * link para limpá-los).
 */
export default function SeriesShelfList({
  series,
  hasAny,
  clearFiltersHref,
}: {
  series: SeriesShelfItem[];
  hasAny: boolean;
  clearFiltersHref: string;
}) {
  if (series.length === 0) {
    return (
      <p className="bg-primary px-5 py-8 text-center text-contrast/70">
        {hasAny ? (
          <>
            Nenhuma série com esses filtros.{" "}
            <Link href={clearFiltersHref} className="text-interaction underline-offset-4 hover:underline">
              Limpar filtros
            </Link>
          </>
        ) : (
          "Você ainda não tem séries. Cadastre uma em “Nova série” e os volumes entram na estante de uma vez."
        )}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {series.map((item, index) => (
        <li
          key={item.id}
          data-tour="series-card"
          className="shelf-item-in"
          style={{ "--d": seriesCardDelay(index) } as CSSProperties}
        >
          <SeriesCard item={item} index={index} />
        </li>
      ))}
    </ul>
  );
}
