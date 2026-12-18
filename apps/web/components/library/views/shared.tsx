import { FilterBar } from "@/components/library/FilterBar";
import LibraryEmptyState from "@/components/library/LibraryEmptyState";
import ShelfTabs from "@/components/library/ShelfTabs";
import ShelvesToggle from "@/components/library/ShelvesToggle";
import ViewToggle from "@/components/library/ViewToggle";
import { apiRequest } from "@/lib/api/server";
import { LibrarySpineListSchema, ListBooksResponseSchema, type ListBooksQuery } from "@rainbound/contracts/books";
import { ALL_STATUS_PARAM, buildLibraryHref } from "@rainbound/core/books/library";
import type { LibraryPageState } from "@rainbound/core/books/libraryPage";
import { buildShelfTabs } from "@rainbound/core/shelves/groups";
import type { getLibraryContext } from "@rainbound/core/views/library";

export type LibraryContext = Awaited<ReturnType<typeof getLibraryContext>>;
export type LibraryShelf = LibraryContext["shelves"][number];
export type LibraryState = LibraryPageState<LibraryShelf>;

export type LibraryViewProps = {
  state: LibraryState;
  context: LibraryContext;
  chrome: LibraryChrome;
};

export function itemCount(total: number) {
  return `${total} ${total === 1 ? "item" : "itens"}`;
}

export function fetchLibraryBooks(state: LibraryState, extra: ListBooksQuery) {
  return apiRequest("/v1/books", {
    query: { ...state.bookFilters, ...extra },
    schema: ListBooksResponseSchema,
  });
}

export function shelfSummaries(shelves: LibraryShelf[]) {
  return shelves.map(({ id, name, description, color }) => ({ id, name, description, color }));
}

/* Todos os livros com os filtros, só com o que a lombada mostra (a estante em lombadas). */
export function fetchLibrarySpines(state: LibraryState) {
  return apiRequest("/v1/library/spines", { query: state.bookFilters, schema: LibrarySpineListSchema });
}

/* Prateleiras para a seleção em massa ("Colocar em..."). */
export function shelfOptions(shelves: LibraryShelf[]) {
  return shelves.map(({ id, name }) => ({ id, name }));
}

/* O que se repete em toda visão da estante: abas, barra de filtros e aviso de estante vazia. */
export function buildLibraryChrome(
  state: LibraryState,
  context: LibraryContext,
  storage: { used: number; limit: number },
) {
  const { mode, view, page, linkParams, shelf } = state;
  const isSeriesShelf = mode === "series";

  /* Na visão por prateleiras não há página. */
  const viewParams = { ...linkParams, page: mode === "overview" ? undefined : page };

  const tabs = (
    <ShelfTabs
      tabs={buildShelfTabs({
        typeCounts: context.typeCounts,
        seriesCount: context.seriesCount,
        layout: context.library.shelfLayout,
        linkParams,
        current: state.currentTab,
        openShelf: shelf ? { id: shelf.id, name: shelf.name, count: shelf.count } : undefined,
      })}
      aside={isSeriesShelf ? undefined : <ViewToggle view={view} params={viewParams} />}
    />
  );

  /*
   * `resultLabel`: o botão da gaveta do celular ("Ver 12 livros"). Na aba
   * de séries não há "Sem séries", ordem nem lombadas/capas; "Agrupar por
   * prateleira" só em Todas; "Selecionar" aparece sozinho onde há a seleção
   * (LibrarySelectionProvider).
   */
  const filterBar = (resultLabel: string) => (
    <FilterBar
      q={state.q}
      status={state.status}
      hideSeries={state.hasSeries && !isSeriesShelf ? state.hideSeries : undefined}
      sort={state.sort}
      showSort={!isSeriesShelf}
      marker={view === "spines" || isSeriesShelf ? "ribbon" : "dot"}
      groupToggle={
        state.isMain
          ? {
              bar: <ShelvesToggle enabled={context.library.shelves} variant="bar" />,
              sheet: <ShelvesToggle enabled={context.library.shelves} variant="sheet" />,
            }
          : undefined
      }
      viewToggle={
        isSeriesShelf ? undefined : <ViewToggle view={view} params={viewParams} variant="tiles" />
      }
      resultLabel={resultLabel}
    />
  );

  const emptyState = (
    <LibraryEmptyState
      isMain={state.isMain}
      clearFiltersHref={
        state.isFiltered
          ? buildLibraryHref({
              ...linkParams,
              q: undefined,
              status: ALL_STATUS_PARAM,
              hideSeries: state.hasSeries ? false : undefined,
            })
          : undefined
      }
    />
  );

  return { storage, tabs, filterBar, emptyState };
}

export type LibraryChrome = ReturnType<typeof buildLibraryChrome>;
