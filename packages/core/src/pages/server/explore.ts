import { NotFoundError } from "../../common/errors";
import { getCommunityNumbers } from "../../works/server/community";
import { getExploreRankings, getExploreShowcase, listExploreWorks } from "../../works/server/lists";
import { catalogMode, type ExploreParams } from "../../works/params";
import { getExploreSeries } from "../../works/server/seriesPage";
import { findShelfTag, getShelfTags } from "../../works/server/shelves";
import { scheduleExploreStatsRefreshIfStale } from "../../works/server/stats";
import { getExploreWork } from "../../works/server/workPage";

/*
 * Explorar (aberto a visitantes: `viewerId` null). Cada parte da página
 * recebe os mesmos parâmetros da URL do site (parseExploreParams).
 */

/* Vitrine: carrossel e fileiras, as prateleiras de todo mundo e quantas obras há. */
export async function getExploreShowcaseView(viewerId: string | null, params: ExploreParams) {
  const [{ slides, rows }, shelfTags, all] = await Promise.all([
    getExploreShowcase(viewerId, params.type, params.view),
    getShelfTags(params.type),
    listExploreWorks(viewerId, { list: "todas", type: params.type, mode: "misto", pageSize: 1 }),
  ]);

  return { slides, rows, shelfTags, all };
}

/* Grade de uma lista ("Ver tudo") ou de uma prateleira de todo mundo. */
export async function getExploreListView(viewerId: string | null, params: ExploreParams) {
  const list = params.list ?? "mais-lidas";
  const shelf = params.shelf ? await findShelfTag(params.shelf) : null;
  const { items, total } = await listExploreWorks(viewerId, {
    ...params,
    list,
    mode: params.view,
    shelfIds: params.shelf ? (shelf?.shelfIds ?? []) : undefined,
  });

  return { list, shelf, items, total };
}

/* Catálogo: obras soltas e séries com filtros, ordem e página. */
export async function getExploreCatalogView(viewerId: string | null, params: ExploreParams) {
  return listExploreWorks(viewerId, { ...params, list: "todas", mode: catalogMode(params.kind) });
}

/* Rankings em pódio (de todo mundo ou de quem você segue). */
export function getExploreRankingsView(viewerId: string | null, params: ExploreParams) {
  return getExploreRankings(viewerId, params.type, params.scope, params.view);
}

/* Números da comunidade (e atualiza os números do Explorar se passaram do prazo). */
export async function getExploreCommunity() {
  scheduleExploreStatsRefreshIfStale();

  return getCommunityNumbers();
}

export async function getExploreWorkView(viewerId: string | null, id: number) {
  const work = await getExploreWork(viewerId, id);

  if (!work) throw new NotFoundError("Obra não encontrada.");

  return work;
}

export async function getExploreSeriesView(viewerId: string | null, id: number) {
  const series = await getExploreSeries(viewerId, id);

  if (!series) throw new NotFoundError("Série não encontrada.");

  return series;
}
