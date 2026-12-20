import { prisma } from "@rainbound/db";
import type { Prisma } from "@rainbound/db/client";
import type { ContentType, ReadingStatus } from "@rainbound/db/enums";

import { NotFoundError } from "../../common/errors";
import { isSortOption } from "../../preferences/library";
import { LIBRARY_PAGE_SIZE, type SortOption } from "../../books/library";
import { toSpineBook } from "../../books/spine";

/*
 * Consultas da estante (/library). Sempre filtradas pelo dono.
 */

/*
 * Ordenações feitas no banco. Título fica de fora: é ordenado em JS com
 * `localeCompare("pt-BR")`, porque a collation do Postgres (ex.: "C" na
 * imagem alpine) não ordena acentos e maiúsculas como esperado.
 */
export const orderByOptions = {
  added_desc: { createdAt: "desc" },
  added_asc: { createdAt: "asc" },
  progress_desc: [{ progress: { percentage: "desc" } }, { createdAt: "desc" }],
  progress_asc: [{ progress: { percentage: "asc" } }, { createdAt: "desc" }],
} satisfies Partial<
  Record<
    SortOption,
    | Prisma.BookOrderByWithRelationInput
    | Prisma.BookOrderByWithRelationInput[]
  >
>;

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

export type LibraryQuery = {
  q?: string;
  status?: ReadingStatus;
  type?: ContentType;
  shelfId?: number;
  hideSeries?: boolean;
  sort?: string;
  page?: number;
  /* Todos de uma vez (a visão por prateleiras), sem páginas. */
  all?: boolean;
};

/*
 * A estante de uma pessoa com filtros, ordem e página (GET /v1/books). Ordem
 * desconhecida cai na padrão (mais recentes).
 */
export async function listLibraryBooks(userId: string, query: LibraryQuery) {
  const sort: SortOption = isSortOption(query.sort) ? query.sort : "added_desc";
  const page = query.all ? 1 : (query.page ?? 1);
  const where = libraryWhereFor(userId, query);

  const [books, total] = await Promise.all([
    query.all ? getAllLibraryBooks(where, sort) : getLibraryPageBooks(where, sort, page),
    countLibraryBooks(where),
  ]);

  return { books, total, page, pageSize: query.all ? total : LIBRARY_PAGE_SIZE };
}

function libraryWhereFor(userId: string, query: LibraryQuery) {
  return buildLibraryWhere({
    userId,
    q: query.q || undefined,
    status: query.status,
    hideSeries: query.hideSeries,
    type: query.type ?? null,
    shelfId: query.shelfId,
  });
}

/* Só as colunas que a lombada e o painel do livro usam (toSpineBook) e as prateleiras. */
const spineSelect = {
  id: true,
  title: true,
  creator: true,
  type: true,
  format: true,
  status: true,
  coverUrl: true,
  filePath: true,
  pageCount: true,
  seriesId: true,
  volumeNumber: true,
  spineColor: true,
  byChapters: true,
  releaseStatus: true,
  releaseWeekday: true,
  latestChapter: true,
  latestChapterAt: true,
  series: { select: { name: true, spineColor: true } },
  progress: { select: { percentage: true, currentPosition: true, totalPositions: true, locator: true } },
  shelves: { select: { shelfId: true } },
} satisfies Prisma.BookSelect;

/*
 * Todos os livros da estante com os filtros, já como lombadas (GET
 * /v1/library/spines): a estante em lombadas pagina no navegador por
 * fileiras e precisa de todos, mas não do livro inteiro (descrição, datas,
 * arquivo...).
 */
export async function listLibrarySpines(userId: string, query: LibraryQuery) {
  const sort: SortOption = isSortOption(query.sort) ? query.sort : "added_desc";
  const titleSort = isTitleSort(sort);
  const books = await prisma.book.findMany({
    where: libraryWhereFor(userId, query),
    orderBy: titleSort ? undefined : orderByFor(sort),
    select: spineSelect,
  });

  if (titleSort) books.sort(compareTitles(sort));

  return books.map((book) => ({ ...toSpineBook(book), shelves: book.shelves }));
}

/* Um livro da pessoa como a estante mostra (NotFoundError se não for dela). */
export async function getLibraryBook(userId: string, bookId: number): Promise<LibraryBook> {
  const book = await prisma.book.findFirst({ where: { id: bookId, userId }, include: bookInclude });

  if (!book) throw new NotFoundError("Livro não encontrado.");

  return book;
}
