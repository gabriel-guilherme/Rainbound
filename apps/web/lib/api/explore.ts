import { buildExploreHref, type ExploreParams } from "@rainbound/core/works/params";
import type * as explore from "@rainbound/core/pages/server/explore";

import { apiRequest } from "./server";

/*
 * Partes do Explorar pela API (/v1/explore/<parte>), com os mesmos
 * parâmetros da URL do site (buildExploreHref faz o caminho de volta).
 */

type Section = {
  showcase: typeof explore.getExploreShowcaseView;
  list: typeof explore.getExploreListView;
  catalog: typeof explore.getExploreCatalogView;
  rankings: typeof explore.getExploreRankingsView;
};

export function loadExplore<S extends keyof Section>(section: S, params: ExploreParams) {
  const search = buildExploreHref(params).split("?")[1] ?? "";
  const query = Object.fromEntries(new URLSearchParams(search));

  return apiRequest<Awaited<ReturnType<Section[S]>>>(`/v1/explore/${section}`, { query });
}
