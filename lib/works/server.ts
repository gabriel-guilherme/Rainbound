import { Prisma } from "@/generated/prisma/client";
import { AccountStatus, type ContentType, type ReadingStatus } from "@/generated/prisma/enums";
import { statusLabel } from "@/lib/books/labels";
import { prisma } from "@/lib/services/prisma";

/*
 * Peças comuns das consultas do Explorar: o item das listas (uma obra
 * solta ou uma série inteira), o filtro de livro que entra nos números e
 * o exemplar (ou a série) de quem vê. Os números são anônimos e só usam
 * livros não privados de contas aprovadas; uma pessoa conta uma vez por
 * obra ou série. As consultas ficam por assunto: lists.ts (listas,
 * vitrine, rankings, com as peças de sql.ts), alsoRead.ts ("quem leu
 * também leu"), shelves.ts (prateleiras das pessoas), community.ts
 * (números da comunidade), workPage.ts (página da obra) e seriesPage.ts
 * (página da série).
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

/* Item das listas: obra fora de série (Work) ou série inteira (WorkSeries). */
export type ExploreItemKind = "work" | "series";

export type ExploreItem = {
  kind: ExploreItemKind;
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  coverUrl: string | null;
  /* Só séries: total de volumes publicados (quando alguém informou). */
  totalVolumes: number | null;
  /* Só obras: a série da qual ela é volume (null se é solta). */
  seriesId: number | null;
  readers: number;
  average: number | null;
  raters: number;
  /* Terminaram nos últimos TRENDING_DAYS dias. */
  trending: number;
  /* Têm a obra em "Quero ler". */
  wanting: number;
  /* Têm a obra em "Lendo". */
  reading: number;
  /*
   * O exemplar de quem está vendo (inclusive privado), para o selo. Numa
   * série, a série da pessoa (sem status: cada volume tem o seu).
   */
  mine: { href: string; label: string; status: ReadingStatus | null } | null;
};

export type ExplorePage = { items: ExploreItem[]; total: number };

/* Livro que entra nos números: público e de conta aprovada. */
export const VISIBLE = Prisma.sql`b."isPrivate" = false AND u.status = 'APPROVED'`;
export const VISIBLE_BOOK = { isPrivate: false, user: { status: AccountStatus.APPROVED } } satisfies Prisma.BookWhereInput;

/* O exemplar de quem vê (o mexido por último) de cada obra, para o selo. Visitante (null): nenhum. */
export async function viewerWorks(viewerId: string | null, workIds: number[]) {
  const mine = new Map<number, ExploreItem["mine"]>();

  if (!viewerId || workIds.length === 0) return mine;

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

/* A série de quem vê, por série compartilhada, para o selo "Na estante". */
export async function viewerSeries(viewerId: string | null, workSeriesIds: number[]) {
  const mine = new Map<number, ExploreItem["mine"]>();

  if (!viewerId || workSeriesIds.length === 0) return mine;

  const series = await prisma.series.findMany({
    where: { userId: viewerId, workSeriesId: { in: workSeriesIds } },
    select: { id: true, workSeriesId: true },
  });

  for (const item of series) {
    if (item.workSeriesId && !mine.has(item.workSeriesId)) {
      mine.set(item.workSeriesId, { href: `/library/series/${item.id}`, label: "Na estante", status: null });
    }
  }

  return mine;
}
