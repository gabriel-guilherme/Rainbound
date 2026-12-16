import Link from "next/link";

import { ContentType } from "@rainbound/db/enums";
import { buildLibraryHref } from "@rainbound/core/books/library";
import { typeParam, typePluralLabel } from "@rainbound/core/books/labels";

import WidgetCard from "./WidgetCard";
import type { loadTypesData } from "@rainbound/core/widgets/contentTypes";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Estante por tipo": quantos livros, quadrinhos, mangás e webtoons, com
 * a parte já lida na barra. Uma consulta agrupada por tipo e status.
 * wide: quatro colunas; tall: uma linha por tipo. Para o dono, cada tipo
 * abre a prateleira dele na estante.
 */
export default async function TypesWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { stats } = await loadWidgetData<typeof loadTypesData>("types", { variant, look, owner, isOwner });

  const title = (type: ContentType) =>
    isOwner ? (
      <Link href={buildLibraryHref({ tipo: typeParam[type] })} className="hover:text-danger">
        {typePluralLabel[type]}
      </Link>
    ) : (
      typePluralLabel[type]
    );

  return (
    <WidgetCard title="Estante por tipo">
      <ul className={variant === "wide" ? "grid grid-cols-2 gap-3 sm:grid-cols-4" : "flex flex-col gap-3"}>
        {stats.map((stat) => {
          const percent = stat.total ? Math.round((stat.read / stat.total) * 100) : 0;

          return (
            <li
              key={stat.type}
              className={variant === "wide" ? "flex flex-col gap-1.5 bg-darkest/40 px-3 py-3" : "flex flex-col gap-1.5"}
            >
              <div className={variant === "wide" ? "flex flex-col-reverse gap-0.5" : "flex items-baseline justify-between gap-3"}>
                <span className="text-sm text-contrast/70">{title(stat.type)}</span>
                <span className={`title-shelf tabular-nums ${variant === "wide" ? "text-4xl" : "text-2xl"}`}>{stat.total}</span>
              </div>

              <div aria-hidden="true" className="h-1.5 bg-darkest/60">
                <div className="h-full bg-status-read bar-grow" style={{ width: `${percent}%` }} />
              </div>
              <span className="text-xs tabular-nums text-contrast/55">
                {stat.read} {stat.read === 1 ? "lido" : "lidos"}
              </span>
            </li>
          );
        })}
      </ul>
    </WidgetCard>
  );
}
