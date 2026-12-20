import { prisma } from "@rainbound/db";

import { getAlsoRead, type AlsoReadItem } from "../../../works/server/alsoRead";
import { itemKey } from "../../../works/rules";
import type { WidgetDataProps } from "../../../widgets/types";

/* Obras e séries bem avaliadas que servem de ponto de partida. */
const SOURCES = 4;

/*
 * "Sugestões": o que leu quem leu as favoritas da pessoa (Explorar), sem o
 * que ela já tem. Só para o dono.
 */
export async function loadSuggestionsData({ variant, owner, isOwner }: WidgetDataProps) {
  if (!isOwner) return { items: [] as AlsoReadItem[], hasSources: false };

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

  return { items, hasSources: sources.size > 0 };
}
