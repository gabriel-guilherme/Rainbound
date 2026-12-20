import { isSortOption, type LibraryPreferences } from "../preferences/library";
import { ALL_SHELVES_TAB } from "../shelves/groups";
import { ownShelfKey, SERIES_SHELF_KEY, typeShelfKey } from "../shelves/rules";
import { contentTypeFromParam, isReadingStatus, typeParam } from "../books/labels";
import {
  ALL_BOOKS_PARAM,
  ALL_STATUS_PARAM,
  HIDE_SERIES_PARAM,
  isLibraryView,
  parsePageParam,
  SERIES_SHELF_PARAM,
  SHOW_SERIES_PARAM,
  type LibraryParams,
} from "../books/library";

export type LibrarySearchParams = {
  status?: string;
  series?: string;
  q?: string;
  sort?: string;
  view?: string;
  page?: string;
  tipo?: string;
  prateleira?: string;
};

/*
 * O que a estante mostra embaixo das abas:
 * - "overview": Todas, com "Agrupar por prateleira" ligado (as prateleiras
 *   que a pessoa criou, ou o convite para criar a primeira);
 * - "series": a aba de séries (?tipo=series);
 * - "books": os livros paginados (uma prateleira aberta, um tipo, a estante
 *   inteira com ?tipo=tudo, ou Todas sem agrupar).
 */
export type LibraryMode = "overview" | "series" | "books";

/*
 * Lê a URL da estante com as escolhas salvas na conta: sem ?view=, ?sort=,
 * ?status= ou ?series=, vale a última escolha (os links da página levam os
 * quatro explícitos). Valor inválido é ignorado. `shelves`: as prateleiras
 * da pessoa (?prateleira= de outra ou que não existe: `shelfNotFound`).
 */
export function resolveLibraryPage<S extends { id: number }>({
  params,
  saved,
  shelves,
  seriesCount,
}: {
  params: LibrarySearchParams;
  saved: LibraryPreferences;
  shelves: S[];
  seriesCount: number;
}) {
  const { q } = params;
  const view = isLibraryView(params.view) ? params.view : saved.view;
  const sort = isSortOption(params.sort) ? params.sort : saved.sort;
  const page = parsePageParam(params.page);

  /* ?status=todos: nenhum; sem o parâmetro, o último escolhido. */
  const status =
    params.status === undefined
      ? (saved.status ?? undefined)
      : isReadingStatus(params.status)
        ? params.status
        : undefined;

  /* "Sem séries" só faz sentido para quem tem série. */
  const hasSeries = seriesCount > 0;
  const hideSeries =
    hasSeries &&
    (params.series === HIDE_SERIES_PARAM ? true : params.series === SHOW_SERIES_PARAM ? false : saved.hideSeries);

  /* Qual prateleira está aberta: uma da pessoa, um tipo, a de séries ou a estante inteira. */
  const shelfId = params.prateleira ? Number(params.prateleira) : null;
  const shelf = shelfId ? (shelves.find((item) => item.id === shelfId) ?? null) : null;
  const typeFilter = shelf ? null : contentTypeFromParam(params.tipo);
  const showAll = !shelf && !typeFilter && params.tipo === ALL_BOOKS_PARAM;
  const isSeriesShelf = !shelf && params.tipo === SERIES_SHELF_PARAM;
  /* Todas: sem prateleira aberta (agrupada ou tudo junto). */
  const isMain = !shelf && !typeFilter && !showAll && !isSeriesShelf;

  const mode: LibraryMode = isSeriesShelf ? "series" : isMain && saved.shelves ? "overview" : "books";

  /* Filtros mantidos nos links (abas, paginação, visualização). */
  const linkParams: LibraryParams = {
    q,
    status: status ?? ALL_STATUS_PARAM,
    hideSeries: hasSeries ? hideSeries : undefined,
    sort,
    view,
    tipo: shelf
      ? undefined
      : typeFilter
        ? typeParam[typeFilter]
        : showAll
          ? ALL_BOOKS_PARAM
          : isSeriesShelf
            ? SERIES_SHELF_PARAM
            : undefined,
    prateleira: shelf?.id,
  };

  const currentTab = shelf
    ? ownShelfKey(shelf.id)
    : typeFilter
      ? typeShelfKey(typeFilter)
      : isSeriesShelf
        ? SERIES_SHELF_KEY
        : ALL_SHELVES_TAB;

  const bookFilters = {
    q,
    status,
    hideSeries: hideSeries || undefined,
    type: typeFilter ?? undefined,
    shelfId: shelf?.id,
    sort,
  };

  return {
    mode,
    view,
    sort,
    page,
    q,
    status,
    hasSeries,
    hideSeries,
    shelf,
    shelfNotFound: Boolean(params.prateleira) && !shelf,
    isMain,
    isFiltered: Boolean(q || status || hideSeries),
    linkParams,
    currentTab,
    bookFilters,
  };
}

export type LibraryPageState<S extends { id: number }> = ReturnType<typeof resolveLibraryPage<S>>;
