import { prisma } from "@/lib/services/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type { ContentType, ReadingStatus } from "@/generated/prisma/enums";

import { LIBRARY_PAGE_SIZE, orderByOptions, type SortOption } from "./library";

/*
 * Consultas da estante (/library). Sempre filtradas pelo dono.
 */

/* Livro com o que a estante mostra: progresso, prateleiras e o nome da série. */
const bookInclude = {
  progress: true,
  shelves: { select: { shelfId: true } },
  series: { select: { name: true, spineColor: true } },
} satisfies Prisma.BookInclude;

export type LibraryBook = Prisma.BookGetPayload<{ include: typeof bookInclude }>;

export function buildLibraryWhere({
  userId,
  q,
  status,
  hideSeries,
  type,
  shelfId,
}: {
  userId: string;
  q?: string;
  status?: ReadingStatus;
  hideSeries?: boolean;
  type?: ContentType | null;
  shelfId?: number;
}): Prisma.BookWhereInput {
  return {
    userId,
    status,
    seriesId: hideSeries ? null : undefined,
    type: type ?? undefined,
    shelves: shelfId ? { some: { shelfId } } : undefined,
    OR: q
      ? [
          { title: { contains: q, mode: "insensitive" } },
          { creator: { contains: q, mode: "insensitive" } },
        ]
      : undefined,
  };
}

function isTitleSort(sort: SortOption) {
  return sort === "title_asc" || sort === "title_desc";
}

function orderByFor(sort: SortOption) {
  return sort in orderByOptions
    ? orderByOptions[sort as keyof typeof orderByOptions]
    : orderByOptions.added_desc;
}

/*
 * Título é ordenado em JS para respeitar acentos e maiúsculas do pt-BR
 * (ver comentário em orderByOptions).
 */
function compareTitles(sort: SortOption) {
  return (a: { title: string }, b: { title: string }) => {
    /* `numeric`: "vol. 2" antes de "vol. 10". */
    const comparison = a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base", numeric: true });

    return sort === "title_asc" ? comparison : -comparison;
  };
}

/* Todos os livros que batem com o filtro, na ordem escolhida (visão por prateleiras). */
export async function getAllLibraryBooks(
  where: Prisma.BookWhereInput,
  sort: SortOption,
): Promise<LibraryBook[]> {
  const titleSort = isTitleSort(sort);
  const books = await prisma.book.findMany({
    where,
    orderBy: titleSort ? undefined : orderByFor(sort),
    include: bookInclude,
  });

  if (titleSort) books.sort(compareTitles(sort));

  return books;
}

/* Uma página da estante (prateleira aberta ou a estante inteira). */
export async function getLibraryPageBooks(
  where: Prisma.BookWhereInput,
  sort: SortOption,
  page: number,
): Promise<LibraryBook[]> {
  const skip = (page - 1) * LIBRARY_PAGE_SIZE;

  if (!isTitleSort(sort)) {
    return prisma.book.findMany({
      where,
      orderBy: orderByFor(sort),
      skip,
      take: LIBRARY_PAGE_SIZE,
      include: bookInclude,
    });
  }

  /*
   * Ordena só id + título de todos e busca os dados completos apenas da
   * página atual.
   */
  const titles = await prisma.book.findMany({
    where,
    select: { id: true, title: true },
  });

  titles.sort(compareTitles(sort));

  const pageIds = titles.slice(skip, skip + LIBRARY_PAGE_SIZE).map((book) => book.id);
  const position = new Map(pageIds.map((id, index) => [id, index]));

  const pageBooks = await prisma.book.findMany({
    where: { id: { in: pageIds }, userId: where.userId },
    include: bookInclude,
  });

  return pageBooks.sort(
    (a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
  );
}

export function countLibraryBooks(where: Prisma.BookWhereInput) {
  return prisma.book.count({ where });
}
