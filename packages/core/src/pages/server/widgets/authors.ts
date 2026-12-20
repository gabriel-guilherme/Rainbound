import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { normalizeCreatorName, parseCreators } from "../../../books/creators";
import { visibleBooks } from "../../../books/privacy";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Autores mais lidos": quem mais aparece entre os livros lidos (nome mais usado de cada um). */
export async function loadTopAuthorsData({ owner, isOwner }: WidgetDataProps) {
  const books = await prisma.book.findMany({
    where: { userId: owner.id, status: ReadingStatus.READ, creator: { not: null }, ...visibleBooks(isOwner) },
    select: { creator: true },
  });

  const authors = new Map<string, { count: number; names: Map<string, number> }>();

  for (const book of books) {
    for (const name of new Set(parseCreators(book.creator))) {
      const key = normalizeCreatorName(name);
      const entry = authors.get(key) ?? { count: 0, names: new Map() };

      entry.count += 1;
      entry.names.set(name, (entry.names.get(name) ?? 0) + 1);
      authors.set(key, entry);
    }
  }

  const top = [...authors.values()]
    .map((entry) => ({
      name: [...entry.names].sort((a, b) => b[1] - a[1])[0][0],
      count: entry.count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"))
    .slice(0, 20);

  return { top };
}
