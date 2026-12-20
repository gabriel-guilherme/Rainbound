import { prisma } from "@rainbound/db";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* Prateleiras carregadas (o resto aparece rolando). */
const MAX_SHELVES = 24;
/* Livros de cada prateleira (as lombadas; as capas usam os primeiros). */
const BOOKS_PER_SHELF = 12;

export type ShelfItem = {
  id: number;
  name: string;
  color: string;
  count: number;
  books: SpineBook[];
};

/* "Prateleiras": as prateleiras da pessoa com livros (sem os privados, para quem visita). */
export async function loadShelvesData({ owner, isOwner }: WidgetDataProps) {
  const visible = { book: visibleBooks(isOwner) };

  const rows = await prisma.shelf.findMany({
    where: { userId: owner.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { books: { where: visible } } },
      books: {
        where: visible,
        orderBy: { addedAt: "desc" },
        take: BOOKS_PER_SHELF,
        select: { book: { include: spineBookInclude } },
      },
    },
  });

  const shelves: ShelfItem[] = rows
    .filter((row) => row._count.books > 0)
    .slice(0, MAX_SHELVES)
    .map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      count: row._count.books,
      books: row.books.map(({ book }) => toSpineBook(book)),
    }));

  return { shelves };
}
