import type { ContentType } from "@/generated/prisma/enums";
import { contentTypeFromParam, typeParam } from "@/lib/books/labels";

import { normalizeText } from "./keys";
import { EXPLORE_LISTS, type ExploreList, type ItemMode } from "./rules";

/*
 * Explorar: o que vem na URL (compartilhado entre servidor e navegador):
 * abas, obras ou séries, filtros do Catálogo, ler os parâmetros
 * (parseExploreParams) e montar os links (buildExploreHref).
 */

/* Abas do Explorar (`?aba=`): a vitrine (padrão), o catálogo com filtros e os rankings. */
export const EXPLORE_TABS = [
  { id: "obras", label: "Vitrine" },
  { id: "catalogo", label: "Catálogo" },
  { id: "rankings", label: "Rankings" },
] as const;

export type ExploreTab = (typeof EXPLORE_TABS)[number]["id"];

/* Vitrine e rankings em duas versões (`?ver=series`): obras ou séries. */
export const EXPLORE_VIEWS = [
  { id: "obras", label: "Obras" },
  { id: "series", label: "Séries" },
] as const;

export type ExploreView = (typeof EXPLORE_VIEWS)[number]["id"];

/* De quem contar nos rankings (`?quem=seguindo`): todo mundo ou só quem você segue. */
export const EXPLORE_SCOPES = [
  { id: "todos", label: "Todo mundo" },
  { id: "seguindo", label: "Só quem eu sigo" },
] as const;

export type ExploreScope = (typeof EXPLORE_SCOPES)[number]["id"];

/* Catálogo: ordem (`?ordem=`). */
export const CATALOG_SORTS = [
  { id: "az", label: "A–Z" },
  { id: "lidas", label: "Mais lidas" },
  { id: "notas", label: "Mais bem avaliadas" },
  { id: "novas", label: "Chegaram agora" },
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number]["id"];

/* Catálogo: mostrar tudo, só obras (volumes inclusive) ou só séries (`?mostrar=`). */
export const CATALOG_KINDS = [
  { id: "obras", label: "Obras" },
  { id: "series", label: "Séries" },
] as const;

export type CatalogKind = (typeof CATALOG_KINDS)[number]["id"];

/* Catálogo, nota mínima (`?nota=`): uma opção por estrela ("★ 4+" = média 4,0 ou mais; "★ 5+" = só média 5). */
export const CATALOG_MIN_RATINGS = [1, 2, 3, 4, 5] as const;

export type CatalogMinRating = (typeof CATALOG_MIN_RATINGS)[number];

export const MAX_EXPLORE_QUERY = 80;

export type ExploreParams = {
  tab: ExploreTab;
  type: ContentType | null;
  query: string;
  page: number;
  /* Lista aberta no "Ver tudo"; vazia (sem busca) mostra a vitrine. */
  list: ExploreList | null;
  scope: ExploreScope;
  /* Vitrine e rankings: obras ou séries. */
  view: ExploreView;
  /* Prateleira aberta (`?prateleira=`, o nome normalizado); abre a grade. */
  shelf: string | null;
  /* Catálogo. */
  sort: CatalogSort;
  kind: CatalogKind | null;
  minRating: CatalogMinRating | null;
  /* Esconder as obras que quem vê já tem (`?esconder=minhas`). */
  hideMine: boolean;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function isExploreList(value: unknown): value is ExploreList {
  return typeof value === "string" && Object.hasOwn(EXPLORE_LISTS, value);
}

export function parseExploreParams(params: Record<string, string | string[] | undefined>): ExploreParams {
  const tabRaw = first(params.aba);
  const listRaw = first(params.lista);
  const shelfRaw = normalizeText(first(params.prateleira) ?? "").slice(0, MAX_EXPLORE_QUERY);
  const sortRaw = first(params.ordem);
  const kindRaw = first(params.mostrar);
  const viewRaw = first(params.ver);
  const minRatingRaw = Number(first(params.nota));
  const page = Number(first(params.pagina));

  return {
    tab: EXPLORE_TABS.find((item) => item.id === tabRaw)?.id ?? "obras",
    type: contentTypeFromParam(first(params.tipo)),
    query: (first(params.q) ?? "").trim().slice(0, MAX_EXPLORE_QUERY),
    page: Number.isSafeInteger(page) && page > 1 ? page : 1,
    list: isExploreList(listRaw) ? listRaw : null,
    scope: first(params.quem) === "seguindo" ? "seguindo" : "todos",
    view: viewRaw === "series" ? "series" : "obras",
    shelf: shelfRaw || null,
    sort: CATALOG_SORTS.find((item) => item.id === sortRaw)?.id ?? "az",
    kind: CATALOG_KINDS.find((item) => item.id === kindRaw)?.id ?? null,
    minRating: CATALOG_MIN_RATINGS.find((value) => value === minRatingRaw) ?? null,
    hideMine: first(params.esconder) === "minhas",
  };
}

export function buildExploreHref({
  tab,
  type,
  query,
  page,
  list,
  scope,
  view,
  shelf,
  sort,
  kind,
  minRating,
  hideMine,
}: Partial<ExploreParams>) {
  const search = new URLSearchParams();

  if (tab && tab !== "obras") search.set("aba", tab);
  if (list) search.set("lista", list);
  if (shelf) search.set("prateleira", shelf);
  if (tab !== "catalogo" && view === "series") search.set("ver", "series");
  if (tab === "catalogo" && sort && sort !== "az") search.set("ordem", sort);
  if (tab === "catalogo" && kind) search.set("mostrar", kind);
  if (tab === "catalogo" && minRating) search.set("nota", String(minRating));
  if (tab === "catalogo" && hideMine) search.set("esconder", "minhas");
  if (type) search.set("tipo", typeParam[type]);
  if (query) search.set("q", query);
  if (scope === "seguindo") search.set("quem", scope);
  if (page && page > 1) search.set("pagina", String(page));

  const text = search.toString();

  return text ? `/explorar?${text}` : "/explorar";
}

/* Modo das listas do Catálogo pelo filtro "Mostrar" ("Tudo" mistura obras soltas e séries). */
export function catalogMode(kind: CatalogKind | null): ItemMode {
  return kind ?? "misto";
}

/* Âncora de cada seção da vitrine (atalhos "Ir para"). */
export function showcaseSectionId(list: ExploreList | "prateleiras") {
  return `secao-${list}`;
}
