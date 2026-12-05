import Link from "next/link";

import { typeLabel } from "@/lib/books/labels";
import { formatCreators } from "@/lib/books/creators";
import { prisma } from "@/lib/services/prisma";
import { getAlsoRead, type AlsoReadItem } from "@/lib/works/alsoRead";
import { itemHref, itemKey } from "@/lib/works/rules";

import CoverThumb from "./parts/CoverThumb";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/* Quantos dos livros mais bem avaliados servem de ponto de partida. */
const SOURCES = 4;

/*
 * "Para você": o "quem leu também leu" do Explorar a partir dos livros que
 * a pessoa avaliou melhor (4 ou 5 estrelas, ligados a uma obra). Volume de
 * série parte da série inteira. Junta as listas, soma as pessoas em comum
 * e tira o que a pessoa já tem. Só para o dono (fora do catálogo do perfil).
 */
export default async function Suggestions({ variant, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const [favorites, mine, mySeries] = await Promise.all([
    prisma.book.findMany({
      where: { userId: owner.id, rating: { gte: 4 }, workId: { not: null } },
      orderBy: [{ rating: "desc" }, { updatedAt: "desc" }],
      take: SOURCES * 3,
      select: { workId: true, series: { select: { workSeriesId: true } } },
    }),
    prisma.book.findMany({ where: { userId: owner.id, workId: { not: null } }, select: { workId: true } }),
    prisma.series.findMany({ where: { userId: owner.id, workSeriesId: { not: null } }, select: { workSeriesId: true } }),
  ]);

  /* Pontos de partida sem repetir (vários volumes da mesma série contam uma vez). */
  const sources = new Map<string, { kind: "work" | "series"; id: number }>();

  for (const book of favorites) {
    const source = book.series?.workSeriesId
      ? { kind: "series" as const, id: book.series.workSeriesId }
      : { kind: "work" as const, id: book.workId! };

    if (sources.size < SOURCES) sources.set(itemKey(source), source);
  }

  const owned = new Set([
    ...mine.map((book) => itemKey({ kind: "work", id: book.workId! })),
    ...mySeries.map((series) => itemKey({ kind: "series", id: series.workSeriesId! })),
  ]);

  const lists = await Promise.all([...sources.values()].map((source) => getAlsoRead(source)));
  const merged = new Map<string, AlsoReadItem>();

  for (const item of lists.flat()) {
    const key = itemKey(item);

    if (owned.has(key) || sources.has(key)) continue;

    const current = merged.get(key);
    merged.set(key, current ? { ...current, shared: current.shared + item.shared } : item);
  }

  const items = [...merged.values()]
    .sort((a, b) => b.shared - a.shared || a.title.localeCompare(b.title, "pt-BR"))
    .slice(0, variant === "wide" ? 24 : 16);

  return (
    <WidgetCard title="Para você" action={{ href: "/explorar", label: "Explorar" }}>
      {items.length === 0 ? (
        <p className="text-sm text-contrast/60">
          {sources.size === 0
            ? "Avalie com 4 ou 5 estrelas alguns livros ligados ao Explorar para receber sugestões."
            : "Ainda sem sugestões: poucas pessoas leram o mesmo que você."}
        </p>
      ) : variant === "wide" ? (
        <ul className={`${HORIZONTAL_SCROLL} gap-4`}>
          {items.map((item) => (
            <li key={itemKey(item)} className="w-24 shrink-0">
              <Link href={itemHref(item)} className="group block">
                <CoverThumb
                  coverUrl={item.coverUrl}
                  width={96}
                  className="shadow-[0_10px_16px_-10px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1"
                />
                <span className="mt-2 block truncate text-sm font-medium group-hover:text-danger">{item.title}</span>
                <span className="block truncate text-xs text-contrast/50">{sharedLabel(item.shared)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={`${VERTICAL_SCROLL} flex flex-col`}>
          {items.map((item) => (
            <li key={itemKey(item)} className="border-t border-contrast/10 first:border-t-0">
              <Link href={itemHref(item)} className="group grid grid-cols-[36px_minmax(0,1fr)] items-center gap-3 py-2.5">
                <CoverThumb coverUrl={item.coverUrl} width={36} />
                <span className="min-w-0">
                  <span className="block truncate font-medium group-hover:text-danger">{item.title}</span>
                  <span className="block truncate text-xs text-contrast/55">
                    {formatCreators(item.creator) || typeLabel[item.type]} · {sharedLabel(item.shared)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/* Pessoas que leram o mesmo que você e também têm este. */
function sharedLabel(shared: number) {
  return `${shared} ${shared === 1 ? "leitor" : "leitores"} em comum`;
}
