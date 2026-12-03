import type { ContentType } from "@/generated/prisma/enums";
import { contentTypeFromParam, typeParam } from "@/lib/books/labels";

import { normalizeText } from "./keys";

/*
 * Explorar: regras da página (compartilhado entre servidor e navegador):
 * abas, listas, filtros, links e os textos dos números. As chaves que
 * ligam os livros às obras ficam em keys.ts.
 */

/* Abas do Explorar (`?aba=`): a vitrine (padrão), todas as obras com filtros e os rankings. */
export const EXPLORE_TABS = [
  { id: "obras", label: "Vitrine" },
  { id: "todas", label: "Todas as obras" },
  { id: "rankings", label: "Rankings" },
] as const;

export type ExploreTab = (typeof EXPLORE_TABS)[number]["id"];

/*
 * Listas de obras (`?lista=`): cada uma é uma fileira da vitrine e, no
 * "Ver tudo", a grade inteira naquela ordem. A busca usa "mais-lidas".
 */
export const EXPLORE_LISTS = {
  "em-alta": { title: "Em alta", hint: "Quem terminou de ler nos últimos 30 dias." },
  "bem-avaliadas": { title: "Mais bem avaliadas", hint: "Média das notas, com mais peso para quem tem mais avaliações." },
  novas: { title: "Chegaram agora", hint: "As obras que entraram no Rainbound por último." },
  desejadas: { title: "Mais desejadas", hint: "Mais gente com “Quero ler”." },
  "mais-lidas": { title: "Mais lidas", hint: "Quantas pessoas têm a obra na estante." },
  "seguindo-lendo": {
    title: "Quem você segue está lendo",
    hint: "O que está em “Lendo” na estante de quem você segue (perfis públicos).",
  },
  todas: { title: "Todas as obras", hint: "Tudo o que está no Rainbound, de A a Z." },
} as const;

export type ExploreList = keyof typeof EXPLORE_LISTS;

/* Fileiras da vitrine, nesta ordem. */
export const SHOWCASE_LISTS: ExploreList[] = ["em-alta", "seguindo-lendo", "bem-avaliadas", "novas", "desejadas"];

/* Fileiras que ganham slide no destaque (a de quem você segue fica só na fileira). */
export const HERO_LISTS: ExploreList[] = ["em-alta", "bem-avaliadas", "novas", "desejadas"];

/* Listas que sempre contam só quem a pessoa segue. */
export const FOLLOWING_LISTS: ExploreList[] = ["seguindo-lendo"];

/* De quem contar nos rankings (`?quem=seguindo`): todo mundo ou só quem você segue. */
export type ExploreScope = "todos" | "seguindo";

/* Aba "Todas as obras": ordem (`?ordem=`) e nota mínima (`?nota=`). */
export const CATALOG_SORTS = [
  { id: "az", label: "A–Z" },
  { id: "lidas", label: "Mais lidas" },
  { id: "notas", label: "Mais bem avaliadas" },
  { id: "novas", label: "Chegaram agora" },
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number]["id"];

export const CATALOG_MIN_RATINGS = [3, 4] as const;

export type CatalogMinRating = (typeof CATALOG_MIN_RATINGS)[number];

export const EXPLORE_PAGE_SIZE = 24;

/* Explorar vazio (ninguém tem livro público ainda). */
export const EXPLORE_EMPTY_TEXT =
  "Ainda não há obras por aqui. Elas aparecem quando alguém coloca um livro público na estante.";
export const SHOWCASE_ROW_SIZE = 12;
export const RANKING_SIZE = 10;
export const RANKING_SIDE_SIZE = 5;
export const ALSO_READ_SIZE = 8;

/*
 * Prateleiras das pessoas (Explorar): um nome só aparece quando pelo
 * menos tantas pessoas o usam, para não expor uma prateleira pessoal
 * ("Presente da Ana") de uma pessoa só.
 */
export const SHELF_TAG_MIN_PEOPLE = 2;
export const SHELF_TAG_LIMIT = 24;

/* Números da comunidade: tempo de leitura na semana, obras terminadas no mês. */
export const COMMUNITY_WEEK_DAYS = 7;
export const COMMUNITY_MONTH_DAYS = 30;
export const MAX_EXPLORE_QUERY = 80;

/* Leituras terminadas nesse período contam para "Em alta". */
export const TRENDING_DAYS = 30;

export type ExploreParams = {
  tab: ExploreTab;
  type: ContentType | null;
  query: string;
  page: number;
  /* Lista aberta no "Ver tudo"; vazia (sem busca) mostra a vitrine. */
  list: ExploreList | null;
  scope: ExploreScope;
  /* Prateleira aberta (`?prateleira=`, o nome normalizado); abre a grade. */
  shelf: string | null;
  /* Aba "Todas as obras". */
  sort: CatalogSort;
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
  const minRatingRaw = Number(first(params.nota));
  const page = Number(first(params.pagina));

  return {
    tab: EXPLORE_TABS.find((item) => item.id === tabRaw)?.id ?? "obras",
    type: contentTypeFromParam(first(params.tipo)),
    query: (first(params.q) ?? "").trim().slice(0, MAX_EXPLORE_QUERY),
    page: Number.isSafeInteger(page) && page > 1 ? page : 1,
    list: isExploreList(listRaw) ? listRaw : null,
    scope: first(params.quem) === "seguindo" ? "seguindo" : "todos",
    shelf: shelfRaw || null,
    sort: CATALOG_SORTS.find((item) => item.id === sortRaw)?.id ?? "az",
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
  shelf,
  sort,
  minRating,
  hideMine,
}: Partial<ExploreParams>) {
  const search = new URLSearchParams();

  if (tab && tab !== "obras") search.set("aba", tab);
  if (list) search.set("lista", list);
  if (shelf) search.set("prateleira", shelf);
  if (tab === "todas" && sort && sort !== "az") search.set("ordem", sort);
  if (tab === "todas" && minRating) search.set("nota", String(minRating));
  if (tab === "todas" && hideMine) search.set("esconder", "minhas");
  if (type) search.set("tipo", typeParam[type]);
  if (query) search.set("q", query);
  if (scope === "seguindo") search.set("quem", scope);
  if (page && page > 1) search.set("pagina", String(page));

  const text = search.toString();

  return text ? `/explorar?${text}` : "/explorar";
}

/* Âncora de cada seção da vitrine (atalhos "Ir para"). */
export function showcaseSectionId(list: ExploreList | "prateleiras") {
  return `secao-${list}`;
}

export function workHref(id: number) {
  return `/explorar/obra/${id}`;
}

/*
 * Média ponderada (bayesiana) de "Mais bem avaliadas", calculada no SQL
 * (lib/works/server.ts): com poucas notas, a média puxa para a média
 * geral. Uma obra com uma nota 5 não passa outra com vinte notas 4,8.
 */
export const RANKING_MIN_RATERS = 3;

/* "4,3" com uma casa, como a interface mostra notas. */
export function formatAverage(value: number) {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/* "1 leitor", "3 leitores". */
export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/* O número que ordena cada lista, embaixo do cartão: "5 terminaram", "★ 4,6 · 9 notas"... */
export function listStat(
  list: ExploreList,
  item: { readers: number; average: number | null; raters: number; trending: number; wanting: number; reading: number },
) {
  switch (list) {
    case "seguindo-lendo":
      return plural(item.reading, "pessoa lendo", "pessoas lendo");
    case "em-alta":
      return plural(item.trending, "terminou", "terminaram");
    case "bem-avaliadas":
      return item.average === null ? "Sem notas" : `★ ${formatAverage(item.average)} · ${plural(item.raters, "nota", "notas")}`;
    case "desejadas":
      return plural(item.wanting, "quer ler", "querem ler");
    default:
      return plural(item.readers, "leitor", "leitores");
  }
}
