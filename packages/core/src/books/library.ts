import type { Prisma } from "@rainbound/db/client";

/*
 * Listagem da estante (/library): ordenação, visualização, paginação e o
 * link com os filtros. Rótulos do livro ficam em labels.ts.
 */

export const sortOptions = [
  { value: "added_desc", label: "Mais recentes" },
  { value: "added_asc", label: "Mais antigos" },
  { value: "title_asc", label: "Título (A–Z)" },
  { value: "title_desc", label: "Título (Z–A)" },
  { value: "progress_desc", label: "Mais avançados" },
  { value: "progress_asc", label: "Menos avançados" },
] as const;

export type SortOption = (typeof sortOptions)[number]["value"];

/*
 * Ordenações feitas no banco. Título fica de fora: é ordenado em JS com
 * `localeCompare("pt-BR")`, porque a collation do Postgres (ex.: "C" na
 * imagem alpine) não ordena acentos e maiúsculas como esperado.
 */
export const orderByOptions = {
  added_desc: { createdAt: "desc" },
  added_asc: { createdAt: "asc" },
  progress_desc: [{ progress: { percentage: "desc" } }, { createdAt: "desc" }],
  progress_asc: [{ progress: { percentage: "asc" } }, { createdAt: "desc" }],
} satisfies Partial<
  Record<
    SortOption,
    | Prisma.BookOrderByWithRelationInput
    | Prisma.BookOrderByWithRelationInput[]
  >
>;

/*
 * Visualizações da biblioteca (`?view=`). Lombadas é o padrão (sem escolha
 * salva na conta: preferences).
 */
export const libraryViewOptions = [
  { value: "spines", label: "Lombadas" },
  { value: "covers", label: "Capas" },
] as const;

export type LibraryView = (typeof libraryViewOptions)[number]["value"];

export function isLibraryView(value: unknown): value is LibraryView {
  return libraryViewOptions.some((option) => option.value === value);
}

/*
 * Paginação da biblioteca (`?page=`). 48 fecha linhas inteiras na grade de
 * capas (2, 4 e 6 colunas); na estante, a última prateleira pode ficar
 * incompleta, porque a largura das lombadas varia.
 */
export const LIBRARY_PAGE_SIZE = 48;

/*
 * Lombadas: cada página tem este tanto de fileiras cheias (a quantidade de
 * livros varia com a largura da tela e das lombadas; PagedBookcase). As
 * capas seguem com LIBRARY_PAGE_SIZE.
 */
export const LIBRARY_SPINE_ROWS = 3;

/* Na visão por prateleiras, quantos livros cada prateleira mostra (o nome dela abre o resto). */
export const SHELF_PREVIEW_SIZE = 24;

/* Valor de `?tipo=` que abre a estante inteira, sem separar por prateleira. */
export const ALL_BOOKS_PARAM = "tudo";

/* Valor de `?tipo=` que abre a prateleira de séries (as séries da pessoa, com busca e status). */
export const SERIES_SHELF_PARAM = "series";

export const ALL_STATUS_PARAM = "todos";

export const HIDE_SERIES_PARAM = "ocultar";
export const SHOW_SERIES_PARAM = "mostrar";

/* Página da URL como inteiro ≥ 1; qualquer outra coisa vira 1. */
export function parsePageParam(value: unknown): number {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return 1;
  }

  const page = Number(value);

  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/*
 * Números de página a mostrar: primeira, última e as vizinhas da atual; o
 * resto vira reticências. Ex.: página 6 de 12 → 1 … 5 6 7 … 12.
 */
export function pageItems(page: number, totalPages: number): (number | "gap")[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);

  /* Evita reticências que escondem uma página só (1 … 3 vira 1 2 3). */
  if (page <= 4) [2, 3, 4, 5].forEach((p) => pages.add(p));
  if (page >= totalPages - 3) {
    [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));
  }

  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];

  sorted.forEach((p, index) => {
    if (index > 0 && p - sorted[index - 1] > 1) items.push("gap");
    items.push(p);
  });

  return items;
}

export type LibraryParams = {
  tipo?: string;
  prateleira?: number;
  q?: string;
  status?: string;
  hideSeries?: boolean;
  sort?: string;
  view?: string;
  page?: number;
};

/*
 * Monta o link da biblioteca mantendo os filtros. Página 1 fica fora da
 * URL. Visualização, ordem, status e "Sem séries" vão sempre que informados:
 * sem eles, a estante usa a última escolha salva na conta, que pode não ser
 * a padrão.
 */
export function buildLibraryHref(params: LibraryParams) {
  const search = new URLSearchParams();

  if (params.tipo) search.set("tipo", params.tipo);
  if (params.prateleira) search.set("prateleira", String(params.prateleira));
  if (params.q) search.set("q", params.q);
  if (params.status) search.set("status", params.status);
  if (params.hideSeries !== undefined) {
    search.set("series", params.hideSeries ? HIDE_SERIES_PARAM : SHOW_SERIES_PARAM);
  }
  if (params.sort) search.set("sort", params.sort);
  if (params.view) search.set("view", params.view);
  if (params.page && params.page > 1) search.set("page", String(params.page));

  const query = search.toString();

  return query ? `/library?${query}` : "/library";
}
