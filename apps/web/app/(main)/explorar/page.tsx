import type { Metadata } from "next";

import PageTabs from "@/components/common/PageTabs";
import SegmentedLinks from "@/components/common/SegmentedLinks";
import CommunityNumbers from "@/components/explore/CommunityNumbers";
import ExploreCatalog from "@/components/explore/ExploreCatalog";
import ExploreFilters from "@/components/explore/ExploreFilters";
import ExploreListGrid from "@/components/explore/ExploreListGrid";
import ExploreRankings from "@/components/explore/ExploreRankings";
import ExploreShowcase from "@/components/explore/ExploreShowcase";
import { getViewerId } from "@/lib/auth/session";
import type { getExploreCommunity } from "@rainbound/core/pages/server/explore";

import { apiRequest } from "@/lib/api/server";
import {
  buildExploreHref,
  EXPLORE_SCOPES,
  EXPLORE_TABS,
  EXPLORE_VIEWS,
  parseExploreParams,
} from "@rainbound/core/works/params";

/*
 * Canonical: a aba (e a versão obras/séries), sem filtros, busca e página,
 * para os buscadores não tratarem cada combinação como uma página (robots.ts).
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { tab, view } = parseExploreParams(await searchParams);

  return { title: "Explorar", alternates: { canonical: buildExploreHref({ tab, view }) } };
}

/*
 * Explorar (/explorar): as obras de todo mundo no Rainbound (por enquanto
 * só as fora de série), com os números de leitores e notas (anônimos, só
 * livros não privados). No topo, os números da comunidade; embaixo, a aba:
 * - Vitrine (padrão, ExploreShowcase); o "Ver tudo" (?lista=), a busca
 *   (?q=) e uma prateleira (?prateleira=) abrem a grade (ExploreListGrid);
 * - Catálogo (?aba=catalogo, ExploreCatalog), com filtros e paginação;
 * - Rankings (?aba=rankings, ExploreRankings), de todo mundo ou só de
 *   quem você segue (?quem=seguindo).
 * Vitrine e rankings comparam igual com igual, em duas versões
 * (?ver=series): obras (volumes inclusive) ou séries.
 * Filtro por tipo (?tipo=) em todas.
 * Aberto a visitantes (sem conta ou com pedido não aprovado): veem tudo
 * menos o que é de quem vê (selos da estante, quem você segue, "esconder
 * as que já tenho"), e os botões de pôr na estante levam ao login.
 */
export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewerId = await getViewerId();
  const parsed = parseExploreParams(await searchParams);
  /* Visitante não segue ninguém nem tem estante. */
  const params = viewerId ? parsed : { ...parsed, scope: "todos" as const, hideMine: false };
  const showGrid = params.tab === "obras" && (params.list !== null || params.query !== "" || params.shelf !== null);
  const isShowcase = params.tab === "obras" && !showGrid;
  /* A API também atualiza os números das listas se estiverem velhos (quem chega depois vê os novos). */
  const numbers = await apiRequest<Awaited<ReturnType<typeof getExploreCommunity>>>("/v1/explore/community");

  return (
    /*
     * Topo compacto (título com os números; abas, tipos e busca numa linha):
     * com o destaque da vitrine (altura pela tela, ExploreHero), tudo até o
     * fim dele cabe na primeira tela, com uma folga depois.
     */
    <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 pb-10 pt-24 sm:gap-5 sm:px-6 sm:pt-28 lg:px-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="shrink-0">
          <h1 className="title-shelf text-4xl text-contrast sm:text-5xl">Explorar</h1>
          <p className="mt-1 text-sm text-contrast/70">O que se lê no Rainbound e o que as pessoas acharam.</p>
        </div>

        <div className={`lg:pb-1 ${isShowcase ? "" : "max-sm:hidden"}`}>
          <CommunityNumbers numbers={numbers} />
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-5">
        <div data-tour="explore-tabs" className="shrink-0">
          <PageTabs
            label="Seções do Explorar"
            tabs={EXPLORE_TABS.map((item) => ({
              id: item.id,
              label: item.label,
              href: buildExploreHref({ tab: item.id, type: params.type, view: params.view }),
              active: params.tab === item.id,
            }))}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {params.tab !== "catalogo" && (
            <div data-tour="explore-view" className="shrink-0">
              <SegmentedLinks
                label="Ver obras ou séries"
                options={EXPLORE_VIEWS.map((view) => ({
                  key: view.id,
                  label: view.label,
                  href: buildExploreHref({ ...params, view: view.id, list: null, page: 1 }),
                  active: params.view === view.id,
                }))}
              />
            </div>
          )}
          <div data-tour="explore-filters" className="min-w-0 sm:flex-1">
            <ExploreFilters params={params} withSearch={params.tab !== "rankings"} />
          </div>
          {params.tab === "rankings" && viewerId && (
            <SegmentedLinks
              label="De quem contar"
              options={EXPLORE_SCOPES.map((scope) => ({
                key: scope.id,
                label: scope.label,
                href: buildExploreHref({ ...params, scope: scope.id, page: 1 }),
                active: params.scope === scope.id,
              }))}
            />
          )}
        </div>
      </div>

      {params.tab === "rankings" ? (
        <ExploreRankings viewerId={viewerId} params={params} />
      ) : params.tab === "catalogo" ? (
        <ExploreCatalog viewerId={viewerId} params={params} />
      ) : showGrid ? (
        <ExploreListGrid viewerId={viewerId} params={params} />
      ) : (
        <ExploreShowcase viewerId={viewerId} params={params} />
      )}
    </div>
  );
}
