import { z } from "zod";

import { IdParamSchema } from "@rainbound/core/common/contracts";
import { ExploreListSchema, ExplorePageSchema, RankingsSchema, ShowcaseSchema } from "@rainbound/core/works/contracts";
import {
  getExploreCatalogView,
  getExploreCommunity,
  getExploreListView,
  getExploreRankingsView,
  getExploreSeriesView,
  getExploreShowcaseView,
  getExploreWorkView,
} from "@rainbound/core/pages/server/explore";
import { listExploreItemKeys } from "@rainbound/core/works/server/lists";
import { parseExploreParams } from "@rainbound/core/works/params";

import { endpoint } from "../http/endpoint";
import { createRouter } from "../http/openapi";

/*
 * Explorar: obras e séries de todo mundo. Aberto a visitantes (sem conta,
 * nada do que é de quem vê). As partes recebem os parâmetros da URL do site
 * (?aba, ?lista, ?tipo, ?q, ?ordem, ?nota, ?esconder, ?ver, ?quem, ?pagina...).
 */

export const exploreRoutes = createRouter();
const tags = ["Explorar"];

const text = (description: string) => z.string().optional().meta({ description });

/* Os mesmos parâmetros da URL do Explorar no site (parseExploreParams). */
const SiteQuerySchema = z.object({
  aba: text("obras (padrão), catalogo ou rankings"),
  lista: text("Lista aberta no \"Ver tudo\" (mais-lidas, em-alta...)"),
  prateleira: text("Prateleira de todo mundo (nome normalizado)"),
  ver: text("series para comparar séries inteiras"),
  ordem: text("Catálogo: az, lidas, notas, novas"),
  mostrar: text("Catálogo: obras ou series"),
  nota: text("Catálogo: nota mínima (1 a 5)"),
  esconder: text("Catálogo: minhas, para esconder as que quem vê já tem"),
  tipo: text("livros, quadrinhos, mangas, webtoons"),
  q: text("Busca"),
  quem: text("seguindo, para só quem você segue"),
  pagina: text("Página"),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/showcase",
  tags,
  access: "viewer",
  summary: "Vitrine: carrossel, fileiras e prateleiras",
  query: SiteQuerySchema,
  response: ShowcaseSchema,
  handler: ({ user, c }) => getExploreShowcaseView(user?.id ?? null, parseExploreParams(c.req.query())),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/list",
  tags,
  access: "viewer",
  summary: 'Grade de uma lista ("Ver tudo") ou de uma prateleira',
  query: SiteQuerySchema,
  response: ExploreListSchema,
  handler: ({ user, c }) => getExploreListView(user?.id ?? null, parseExploreParams(c.req.query())),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/catalog",
  tags,
  access: "viewer",
  summary: "Catálogo com filtros, ordem e página",
  query: SiteQuerySchema,
  response: ExplorePageSchema,
  handler: ({ user, c }) => getExploreCatalogView(user?.id ?? null, parseExploreParams(c.req.query())),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/rankings",
  tags,
  access: "viewer",
  summary: "Rankings em pódio",
  query: SiteQuerySchema,
  response: RankingsSchema,
  handler: ({ user, c }) => getExploreRankingsView(user?.id ?? null, parseExploreParams(c.req.query())),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/community",
  tags,
  access: "viewer",
  summary: "Números da comunidade (tempo lido na semana, leituras terminadas no mês)",
  response: z.unknown(),
  handler: () => getExploreCommunity(),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/works/{id}",
  tags,
  access: "viewer",
  summary: "Página de uma obra",
  params: IdParamSchema,
  response: z.unknown(),
  handler: ({ user, params }) => getExploreWorkView(user?.id ?? null, params.id),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/series/{id}",
  tags,
  access: "viewer",
  summary: "Página de uma série",
  params: IdParamSchema,
  response: z.unknown(),
  handler: ({ user, params }) => getExploreSeriesView(user?.id ?? null, params.id),
});

endpoint(exploreRoutes, {
  method: "get",
  path: "/explore/sitemap",
  tags,
  access: "public",
  summary: "Obras e séries para o sitemap",
  response: z.array(z.object({ kind: z.enum(["work", "series"]), id: z.number().int() })),
  handler: () => listExploreItemKeys(),
});
