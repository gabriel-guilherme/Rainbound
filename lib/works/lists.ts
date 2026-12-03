import { Prisma } from "@/generated/prisma/client";
import type { ContentType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";

import { normalizeText } from "./keys";
import {
  EXPLORE_PAGE_SIZE,
  FOLLOWING_LISTS,
  HERO_LISTS,
  RANKING_MIN_RATERS,
  RANKING_SIDE_SIZE,
  RANKING_SIZE,
  SHOWCASE_LISTS,
  SHOWCASE_ROW_SIZE,
  TRENDING_DAYS,
  type CatalogMinRating,
  type CatalogSort,
  type ExploreList,
  type ExploreScope,
} from "./rules";
import { DAY_MS, viewerWorks, VISIBLE, type ExploreItem, type ExplorePage } from "./server";

/*
 * Listas de obras do Explorar: uma consulta só (listExploreWorks) serve
 * às fileiras da vitrine, ao "Ver tudo", à busca, às prateleiras, à aba
 * Todas as obras e aos rankings. Por enquanto só obras fora de série.
 *
 * Em SQL (e não no client do Prisma) de propósito: agrega em dois níveis
 * (pessoa e obra, depois obra), conta com FILTER, ordena pela média
 * ponderada e pagina com o total junto (COUNT OVER). No client, isso
 * traria todos os livros públicos para o servidor a cada página.
 */

function typeFilter(type: ContentType | null) {
  return type ? Prisma.sql`AND w.type = ${type}::"ContentType"` : Prisma.empty;
}

/* Busca no título e no sobrenome do autor (matchKey já está normalizado). */
function queryFilter(query: string) {
  const text = normalizeText(query);

  return text ? Prisma.sql`AND w."matchKey" LIKE ${`%${text}%`}` : Prisma.empty;
}

/*
 * Só quem a pessoa segue, e só perfis públicos: com um perfil privado,
 * a lista entregaria o que essa pessoa lê.
 */
function scopeFilter(scope: ExploreScope, viewerId: string) {
  return scope === "seguindo"
    ? Prisma.sql`AND b."userId" IN (
        SELECT f."followedId" FROM "Follow" f
        JOIN "User" fu ON fu.id = f."followedId"
        WHERE f."followerId" = ${viewerId} AND fu."isProfilePublic"
      )`
    : Prisma.empty;
}

function shelfFilter(shelfIds: number[] | undefined) {
  return shelfIds
    ? Prisma.sql`AND b.id IN (SELECT "bookId" FROM "ShelfBook" WHERE "shelfId" IN (${Prisma.join(shelfIds)}))`
    : Prisma.empty;
}

/* Média ponderada (bayesiana) com a média geral `o.mean`; ver RANKING_MIN_RATERS. */
const MIN_RATERS = Prisma.raw(String(RANKING_MIN_RATERS));
const WEIGHTED = Prisma.sql`(s.raters::float / (s.raters + ${MIN_RATERS})) * COALESCE(s.average, 0)
  + (${MIN_RATERS}::float / (s.raters + ${MIN_RATERS})) * o.mean`;

/* O que entra e a ordem de cada lista. */
const LIST_SQL: Record<ExploreList, { where: Prisma.Sql; order: Prisma.Sql }> = {
  "em-alta": {
    where: Prisma.sql`AND s.trending > 0`,
    order: Prisma.sql`s.trending DESC, s.readers DESC, w.title`,
  },
  "bem-avaliadas": {
    where: Prisma.sql`AND s.raters > 0`,
    order: Prisma.sql`${WEIGHTED} DESC, s.readers DESC, w.title`,
  },
  novas: {
    where: Prisma.empty,
    order: Prisma.sql`s.arrived DESC, w.id DESC`,
  },
  desejadas: {
    where: Prisma.sql`AND s.wanting > 0`,
    order: Prisma.sql`s.wanting DESC, s.readers DESC, w.title`,
  },
  "mais-lidas": {
    where: Prisma.empty,
    order: Prisma.sql`s.readers DESC, s.average DESC NULLS LAST, w.title`,
  },
  "seguindo-lendo": {
    where: Prisma.sql`AND s.reading > 0`,
    order: Prisma.sql`s.reading_at DESC NULLS LAST, s.reading DESC, w.title`,
  },
  todas: {
    where: Prisma.empty,
    order: Prisma.sql`w.title, w.id`,
  },
};

/* Ordens da aba "Todas as obras" (todas entram; sem nota vão para o fim em "notas"). */
const CATALOG_ORDER: Record<CatalogSort, Prisma.Sql> = {
  az: Prisma.sql`w.title, w.id`,
  lidas: Prisma.sql`s.readers DESC, s.average DESC NULLS LAST, w.title`,
  notas: Prisma.sql`(s.raters > 0) DESC, ${WEIGHTED} DESC, s.readers DESC, w.title`,
  novas: Prisma.sql`s.arrived DESC, w.id DESC`,
};

function minRatingFilter(minRating: CatalogMinRating | null | undefined) {
  return minRating ? Prisma.sql`AND s.average >= ${minRating}` : Prisma.empty;
}

/* Obras que quem vê já tem (qualquer exemplar, inclusive privado). */
function hideMineFilter(hideMine: boolean | undefined, viewerId: string) {
  return hideMine
    ? Prisma.sql`AND NOT EXISTS (SELECT 1 FROM "Book" mb WHERE mb."workId" = w.id AND mb."userId" = ${viewerId})`
    : Prisma.empty;
}

type WorkRow = Omit<ExploreItem, "mine"> & { total: number };

/*
 * Uma lista de obras (fileira da vitrine, "Ver tudo", busca, prateleira ou
 * ranking). `scope` "seguindo" conta só os livros de quem a pessoa segue
 * (as listas de FOLLOWING_LISTS sempre); `shelfIds`, só os livros dessas
 * prateleiras. Na lista "todas" (aba Todas as obras), `sort` escolhe a
 * ordem, `minRating` corta pela nota média e `hideMine` tira as obras
 * que quem vê já tem.
 */
export async function listExploreWorks(
  viewerId: string,
  {
    list,
    type,
    query = "",
    scope = "todos",
    shelfIds,
    sort,
    minRating,
    hideMine,
    page = 1,
    pageSize = EXPLORE_PAGE_SIZE,
  }: {
    list: ExploreList;
    type: ContentType | null;
    query?: string;
    scope?: ExploreScope;
    shelfIds?: number[];
    sort?: CatalogSort;
    minRating?: CatalogMinRating | null;
    hideMine?: boolean;
    page?: number;
    pageSize?: number;
  },
): Promise<ExplorePage> {
  if (shelfIds && shelfIds.length === 0) return { items: [], total: 0 };

  const since = new Date(Date.now() - TRENDING_DAYS * DAY_MS);
  const { where, order: listOrder } = LIST_SQL[list];
  const order = list === "todas" && sort ? CATALOG_ORDER[sort] : listOrder;
  const effectiveScope = FOLLOWING_LISTS.includes(list) ? "seguindo" : scope;

  const rows = await prisma.$queryRaw<WorkRow[]>`
    WITH per_user AS (
      SELECT w.id, b."userId",
        AVG(b.rating) AS rating,
        MAX(b."finishedAt") AS finished,
        MIN(b."createdAt") AS added,
        BOOL_OR(b.status = 'WANT_TO_READ') AS wants,
        BOOL_OR(b.status = 'READING') AS reads,
        MAX(b."updatedAt") FILTER (WHERE b.status = 'READING') AS reading_at
      FROM "Book" b
      JOIN "Work" w ON w.id = b."workId"
      JOIN "User" u ON u.id = b."userId"
      WHERE w."seriesId" IS NULL AND ${VISIBLE}
        ${typeFilter(type)} ${scopeFilter(effectiveScope, viewerId)} ${shelfFilter(shelfIds)}
      GROUP BY w.id, b."userId"
    ),
    stats AS (
      SELECT id,
        COUNT(*)::int AS readers,
        AVG(rating)::float AS average,
        COUNT(rating)::int AS raters,
        COUNT(*) FILTER (WHERE finished >= ${since})::int AS trending,
        COUNT(*) FILTER (WHERE wants)::int AS wanting,
        COUNT(*) FILTER (WHERE reads)::int AS reading,
        MAX(reading_at) AS reading_at,
        MIN(added) AS arrived
      FROM per_user
      GROUP BY id
    ),
    overall AS (
      SELECT COALESCE(SUM(average * raters) / NULLIF(SUM(raters), 0), 0)::float AS mean FROM stats
    )
    SELECT w.id, w.title, w.creator, w.type, w."coverUrl",
      s.readers, s.average, s.raters, s.trending, s.wanting, s.reading,
      COUNT(*) OVER ()::int AS total
    FROM stats s
    JOIN "Work" w ON w.id = s.id
    CROSS JOIN overall o
    WHERE true ${queryFilter(query)} ${where} ${minRatingFilter(minRating)} ${hideMineFilter(hideMine, viewerId)}
    ORDER BY ${order}
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
  `;

  const mine = await viewerWorks(viewerId, rows.map((row) => row.id));

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      creator: row.creator,
      type: row.type,
      coverUrl: row.coverUrl,
      readers: row.readers,
      average: row.average,
      raters: row.raters,
      trending: row.trending,
      wanting: row.wanting,
      reading: row.reading,
      mine: mine.get(row.id) ?? null,
    })),
    total: rows[0]?.total ?? 0,
  };
}

export type ShowcaseSlide = { list: ExploreList; item: ExploreItem };

/*
 * Vitrine: as fileiras e o destaque, um slide por fileira de HERO_LISTS
 * com a obra que a lidera (sem repetir obra entre os slides quando a
 * fileira tem outra).
 */
export async function getExploreShowcase(viewerId: string, type: ContentType | null) {
  const rows = (
    await Promise.all(
      SHOWCASE_LISTS.map(async (list) => ({
        list,
        items: (await listExploreWorks(viewerId, { list, type, pageSize: SHOWCASE_ROW_SIZE })).items,
      })),
    )
  ).filter((row) => row.items.length > 0);

  const used = new Set<number>();
  const slides: ShowcaseSlide[] = rows
    .filter((row) => HERO_LISTS.includes(row.list))
    .map((row) => {
      const item = row.items.find((candidate) => !used.has(candidate.id)) ?? row.items[0];

      used.add(item.id);
      return { list: row.list, item };
    });

  return { slides, rows };
}

export async function getExploreRankings(viewerId: string, type: ContentType | null, scope: ExploreScope) {
  const [topRated, mostRead, trending] = await Promise.all([
    listExploreWorks(viewerId, { list: "bem-avaliadas", type, scope, pageSize: RANKING_SIZE }),
    listExploreWorks(viewerId, { list: "mais-lidas", type, scope, pageSize: RANKING_SIDE_SIZE }),
    listExploreWorks(viewerId, { list: "em-alta", type, scope, pageSize: RANKING_SIDE_SIZE }),
  ]);

  return { topRated: topRated.items, mostRead: mostRead.items, trending: trending.items };
}
