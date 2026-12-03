import { Prisma } from "@/generated/prisma/client";
import { AccountStatus, type ContentType, type ReadingStatus } from "@/generated/prisma/enums";
import { statusLabel } from "@/lib/books/labels";
import { prisma } from "@/lib/services/prisma";

/*
 * Peças comuns das consultas do Explorar: o tipo de uma obra nas listas,
 * o filtro de livro que entra nos números e o exemplar de quem vê. Os
 * números são anônimos e só usam livros não privados de contas aprovadas;
 * uma pessoa conta uma vez por obra. As consultas ficam por assunto:
 * lists.ts (listas, vitrine, rankings), shelves.ts (prateleiras das
 * pessoas), community.ts (números da comunidade) e workPage.ts (página da
 * obra).
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

export type ExploreItem = {
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  coverUrl: string | null;
  readers: number;
  average: number | null;
  raters: number;
  /* Terminaram nos últimos TRENDING_DAYS dias. */
  trending: number;
  /* Têm a obra em "Quero ler". */
  wanting: number;
  /* Têm a obra em "Lendo". */
  reading: number;
  /* O exemplar de quem está vendo (inclusive privado), para o selo. */
  mine: { href: string; label: string; status: ReadingStatus } | null;
};

export type ExplorePage = { items: ExploreItem[]; total: number };

/* Livro que entra nos números: público e de conta aprovada. */
export const VISIBLE = Prisma.sql`b."isPrivate" = false AND u.status = 'APPROVED'`;
export const VISIBLE_BOOK = { isPrivate: false, user: { status: AccountStatus.APPROVED } } satisfies Prisma.BookWhereInput;

/* O exemplar de quem vê (o mexido por último) de cada obra, para o selo. */
export async function viewerWorks(viewerId: string, workIds: number[]) {
  const mine = new Map<number, ExploreItem["mine"]>();

  if (workIds.length === 0) return mine;

  const books = await prisma.book.findMany({
    where: { userId: viewerId, workId: { in: workIds } },
    select: { id: true, workId: true, status: true },
    orderBy: { updatedAt: "desc" },
  });

  for (const book of books) {
    if (book.workId && !mine.has(book.workId)) {
      mine.set(book.workId, { href: `/library/${book.id}`, label: statusLabel[book.status], status: book.status });
    }
  }

  return mine;
}
