import type { ContentType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";

import type { CatalogMinRating, CatalogSort, ExploreScope } from "./params";
import {
  EXPLORE_PAGE_SIZE,
  FOLLOWING_LISTS,
  HERO_LISTS,
  itemKey,
  RANKING_SIDE_SIZE,
  RANKING_SIZE,
  SHOWCASE_LISTS,
  SHOWCASE_ROW_SIZE,
  TRENDING_DAYS,
  type ExploreList,
  type ItemMode,
} from "./rules";
import {
  DAY_MS,
  viewerSeries,
  viewerWorks,
  VISIBLE,
  type ExploreItem,
  type ExploreItemKind,
  type ExplorePage,
} from "./server";
import {
  CATALOG_ORDER,
  COMPLETED,
  SERIES_TARGET,
  hideMineFilter,
  ITEM_DETAILS,
  ITEM_JOINS,
  itemId,
  itemKind,
  LIST_SQL,
  minRatingFilter,
  modeFilter,
  queryFilter,
  scopeFilter,
  shelfFilter,
  typeFilter,
} from "./sql";

/*
 * Listas do Explorar: uma consulta só (listExploreWorks) serve às fileiras
 * da vitrine, ao "Ver tudo", à busca, às prateleiras, ao Catálogo e aos
 * rankings. O modo diz o que é um item e com o que ele é comparado:
 * - "obras": cada obra, inclusive os volumes de série, que competem com
 *   as obras soltas;
 * - "series": cada série inteira (os volumes somam nela);
 * - "misto" (Catálogo): obras soltas e séries juntas.
 * Uma pessoa conta uma vez por item; numa série, a nota dela é a média
 * dos volumes que avaliou. As peças de SQL ficam em sql.ts.
 *
 * Em SQL (e não no client do Prisma) de propósito: agrega em dois níveis
 * (pessoa e item, depois item), conta com FILTER, ordena pela média
 * ponderada e pagina com o total junto (COUNT OVER). No client, isso
 * traria todos os livros públicos para o servidor a cada página.
 */

type ItemRow = Omit<ExploreItem, "mine"> & { total: number };

/*
 * Uma lista (fileira da vitrine, "Ver tudo", busca, prateleira, Catálogo ou
 * ranking), no modo \`mode\`. \`scope\` "seguindo" conta só os livros de quem
 * a pessoa segue (as listas de FOLLOWING_LISTS sempre); \`shelfIds\`, só os
 * livros dessas prateleiras. Na lista "todas" (Catálogo), \`sort\` escolhe a
 * ordem, \`minRating\` corta pela nota média e \`hideMine\` tira o que quem
 * vê já tem. Visitante (\`viewerId\` null): sem selos nem listas de quem segue.
 */
export async function listExploreWorks(
  viewerId: string | null,
  {
    list,
    type,
    mode = "obras",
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
    mode?: ItemMode;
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

  const rows = await prisma.$queryRaw<ItemRow[]>`
    WITH per_user AS (
      SELECT ${itemKind(mode, "w")} AS kind, ${itemId(mode, "w")} AS id, b."userId",
        AVG(b.rating) AS rating,
        MAX(b."finishedAt") AS finished,
        MIN(b."createdAt") AS added,
        BOOL_OR(b.status = 'WANT_TO_READ') AS wants,
        BOOL_OR(b.status = 'READING') AS reads,
        MAX(b."updatedAt") FILTER (WHERE b.status = 'READING') AS reading_at,
        COUNT(DISTINCT w.id) FILTER (WHERE b.status = 'READ') AS read_count,
        MAX(w."volumeNumber") FILTER (WHERE b.status = 'READ') AS read_max
      FROM "Book" b
      JOIN "Work" w ON w.id = b."workId"
      JOIN "User" u ON u.id = b."userId"
      WHERE ${VISIBLE} ${typeFilter(type)} ${modeFilter(mode)}
        ${scopeFilter(effectiveScope, viewerId)} ${shelfFilter(shelfIds)}
      GROUP BY 1, 2, 3
    ),
    ${SERIES_TARGET},
    stats AS (
      SELECT p.kind, p.id,
        COUNT(*)::int AS readers,
        AVG(p.rating)::float AS average,
        COUNT(p.rating)::int AS raters,
        COUNT(*) FILTER (WHERE p.finished >= ${since} AND ${COMPLETED})::int AS trending,
        COUNT(*) FILTER (WHERE p.wants)::int AS wanting,
        COUNT(*) FILTER (WHERE p.reads)::int AS reading,
        MAX(p.reading_at) AS reading_at,
        MIN(p.added) AS arrived
      FROM per_user p
      LEFT JOIN series_target st ON p.kind = 'series' AND st.id = p.id
      GROUP BY p.kind, p.id
    ),
    overall AS (
      SELECT COALESCE(SUM(average * raters) / NULLIF(SUM(raters), 0), 0)::float AS mean FROM stats
    )
    SELECT s.kind, s.id, ${ITEM_DETAILS},
      s.readers, s.average, s.raters, s.trending, s.wanting, s.reading,
      COUNT(*) OVER ()::int AS total
    FROM stats s
    ${ITEM_JOINS}
    CROSS JOIN overall o
    WHERE true ${queryFilter(query)} ${where} ${minRatingFilter(minRating)} ${hideMineFilter(hideMine, viewerId, mode)}
    ORDER BY ${order}
    LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
  `;

  const idsOf = (kind: ExploreItemKind) => rows.filter((row) => row.kind === kind).map((row) => row.id);
  const [myWorks, mySeries] = await Promise.all([
    viewerWorks(viewerId, idsOf("work")),
    viewerSeries(viewerId, idsOf("series")),
  ]);

  return {
    items: rows.map((row) => ({
      kind: row.kind,
      id: row.id,
      title: row.title,
      creator: row.creator,
      type: row.type,
      coverUrl: row.coverUrl,
      totalVolumes: row.totalVolumes,
      seriesId: row.seriesId,
      readers: row.readers,
      average: row.average,
      raters: row.raters,
      trending: row.trending,
      wanting: row.wanting,
      reading: row.reading,
      mine: (row.kind === "series" ? mySeries : myWorks).get(row.id) ?? null,
    })),
    total: rows[0]?.total ?? 0,
  };
}

export type ShowcaseSlide = { list: ExploreList; item: ExploreItem };

/*
 * Vitrine (de obras ou de séries): as fileiras e o destaque, um slide por
 * fileira de HERO_LISTS com o item que a lidera (sem repetir item entre os
 * slides quando a fileira tem outro).
 */
export async function getExploreShowcase(viewerId: string | null, type: ContentType | null, mode: ItemMode) {
  /* Visitante não segue ninguém: sem as fileiras de quem você segue. */
  const lists = viewerId ? SHOWCASE_LISTS : SHOWCASE_LISTS.filter((list) => !FOLLOWING_LISTS.includes(list));
  const rows = (
    await Promise.all(
      lists.map(async (list) => ({
        list,
        items: (await listExploreWorks(viewerId, { list, type, mode, pageSize: SHOWCASE_ROW_SIZE })).items,
      })),
    )
  ).filter((row) => row.items.length > 0);

  const used = new Set<string>();
  const slides: ShowcaseSlide[] = rows
    .filter((row) => HERO_LISTS.includes(row.list))
    .map((row) => {
      const item = row.items.find((candidate) => !used.has(itemKey(candidate))) ?? row.items[0];

      used.add(itemKey(item));
      return { list: row.list, item };
    });

  return { slides, rows };
}

export async function getExploreRankings(
  viewerId: string | null,
  type: ContentType | null,
  scope: ExploreScope,
  mode: ItemMode,
) {
  const [topRated, mostRead, trending] = await Promise.all([
    listExploreWorks(viewerId, { list: "bem-avaliadas", type, scope, mode, pageSize: RANKING_SIZE }),
    listExploreWorks(viewerId, { list: "mais-lidas", type, scope, mode, pageSize: RANKING_SIDE_SIZE }),
    listExploreWorks(viewerId, { list: "em-alta", type, scope, mode, pageSize: RANKING_SIDE_SIZE }),
  ]);

  return { topRated: topRated.items, mostRead: mostRead.items, trending: trending.items };
}
