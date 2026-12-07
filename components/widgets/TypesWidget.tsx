import Link from "next/link";

import { ContentType, ReadingStatus } from "@/generated/prisma/enums";
import { buildLibraryHref } from "@/lib/books/library";
import { typeParam, typePluralLabel } from "@/lib/books/labels";
import { visibleBooks } from "@/lib/books/privacy";
import { prisma } from "@/lib/services/prisma";

import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

const TYPES = [ContentType.BOOK, ContentType.COMIC, ContentType.MANGA, ContentType.WEBTOON];

/*
 * "Estante por tipo": quantos livros, quadrinhos, mangás e webtoons, com
 * a parte já lida na barra. Uma consulta agrupada por tipo e status.
 * wide: quatro colunas; tall: uma linha por tipo. Para o dono, cada tipo
 * abre a prateleira dele na estante.
 */
export default async function TypesWidget({ variant, owner, isOwner }: WidgetProps) {
  const groups = await prisma.book.groupBy({
    by: ["type", "status"],
    where: { userId: owner.id, ...visibleBooks(isOwner) },
    _count: { _all: true },
  });

  const stats = TYPES.map((type) => {
    const ofType = groups.filter((group) => group.type === type);

    return {
      type,
      total: ofType.reduce((sum, group) => sum + group._count._all, 0),
      read: ofType.find((group) => group.status === ReadingStatus.READ)?._count._all ?? 0,
    };
  });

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
