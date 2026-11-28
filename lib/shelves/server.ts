import { prisma } from "@/lib/services/prisma";

import type { ShelfSummary } from "./rules";

/*
 * Consultas das prateleiras (modelo Shelf). Sempre filtradas pelo dono.
 */

const shelfSummarySelect = {
  id: true,
  name: true,
  description: true,
  color: true,
} as const;

const shelfOrder = [{ position: "asc" as const }, { createdAt: "asc" as const }];

export async function getUserShelves(userId: string) {
  const shelves = await prisma.shelf.findMany({
    where: { userId },
    orderBy: shelfOrder,
    select: { ...shelfSummarySelect, _count: { select: { books: true } } },
  });

  return shelves.map(({ _count, ...shelf }) => ({
    ...shelf,
    count: _count.books,
  }));
}

export async function getOwnShelf(userId: string, id: number) {
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  return prisma.shelf.findFirst({
    where: { id, userId },
    select: shelfSummarySelect,
  });
}

export async function getBookShelfIds(userId: string, bookId: number) {
  const rows = await prisma.shelfBook.findMany({
    where: { bookId, shelf: { userId } },
    select: { shelfId: true },
  });

  return rows.map((row) => row.shelfId);
}

/*
 * Prateleiras de cada livro (para o painel da estante), a partir das
 * ligações já carregadas com os livros.
 */
export function shelvesByBook(
  books: { id: number; shelves: { shelfId: number }[] }[],
  shelves: ShelfSummary[],
): Record<number, ShelfSummary[]> {
  const byId = new Map(shelves.map((shelf) => [shelf.id, shelf]));
  const result: Record<number, ShelfSummary[]> = {};

  for (const book of books) {
    const list = book.shelves
      .map((link) => byId.get(link.shelfId))
      .filter((shelf): shelf is ShelfSummary => Boolean(shelf));

    if (list.length > 0) result[book.id] = list;
  }

  return result;
}

/* Ids de todos os livros de uma prateleira (já conferida como da pessoa). */
export async function getShelfBookIds(shelfId: number) {
  const rows = await prisma.shelfBook.findMany({
    where: { shelfId },
    select: { bookId: true },
  });

  return rows.map((row) => row.bookId);
}
