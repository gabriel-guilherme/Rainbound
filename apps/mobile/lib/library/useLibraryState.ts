import { useMemo, useState } from "react";

import type { ReadingStatus } from "@rainbound/db/enums";
import {
  ALL_STATUS_PARAM,
  HIDE_SERIES_PARAM,
  SERIES_SHELF_PARAM,
  SHOW_SERIES_PARAM,
  type LibraryView,
  type SortOption,
} from "@rainbound/core/books/library";
import { typeParam } from "@rainbound/core/books/labels";
import { resolveLibraryPage } from "@rainbound/core/books/libraryPage";
import { ALL_SHELVES_TAB, buildShelfTabs } from "@rainbound/core/shelves/groups";
import type { ContentType } from "@rainbound/db/enums";

import { saveLibraryPreferences } from "./actions";
import type { LibraryContext } from "./types";

/* O que a pessoa escolhe na estante do app. */
export type LibraryChoices = {
  /* Chave da aba (buildShelfTabs): "all", "type:MANGA", "series" ou "shelf:12". */
  tab: string;
  q: string;
  status: ReadingStatus | null;
  hideSeries: boolean;
  sort: SortOption;
  view: LibraryView;
  /* "Agrupar por prateleira" em Todas. */
  grouped: boolean;
};

/* As escolhas salvas na conta valem até a pessoa mudar algo aqui. */
function savedChoices(context: LibraryContext): LibraryChoices {
  const saved = context.library;

  return {
    tab: ALL_SHELVES_TAB,
    q: "",
    status: saved.status,
    hideSeries: saved.hideSeries,
    sort: saved.sort,
    view: saved.view,
    grouped: saved.shelves,
  };
}

/* A aba como os parâmetros da URL do site (?tipo= / ?prateleira=). */
function tabParams(tab: string) {
  if (tab === "series") return { tipo: SERIES_SHELF_PARAM };
  if (tab.startsWith("type:")) return { tipo: typeParam[tab.slice(5) as ContentType] };
  if (tab.startsWith("shelf:")) return { prateleira: tab.slice(6) };

  return {};
}

/*
 * Estado da estante: as escolhas (salvas na conta ou mudadas aqui) lidas
 * pelo mesmo core do site (resolveLibraryPage, buildShelfTabs), que decide
 * a visão, os filtros da lista de livros e as abas. Mudar a visualização,
 * a ordem, o status, "Sem séries" ou "Agrupar" salva na conta, como no site.
 */
export function useLibraryState(context: LibraryContext | undefined) {
  const [overrides, setOverrides] = useState<Partial<LibraryChoices>>({});

  const choices = useMemo(
    () => (context ? { ...savedChoices(context), ...overrides } : null),
    [context, overrides],
  );

  const resolved = useMemo(() => {
    if (!context || !choices) return null;

    const state = resolveLibraryPage({
      params: {
        ...tabParams(choices.tab),
        q: choices.q.trim() || undefined,
        status: choices.status ?? ALL_STATUS_PARAM,
        series: choices.hideSeries ? HIDE_SERIES_PARAM : SHOW_SERIES_PARAM,
        sort: choices.sort,
        view: choices.view,
      },
      saved: { ...context.library, shelves: choices.grouped },
      shelves: context.shelves,
      seriesCount: context.seriesCount,
    });

    const tabs = buildShelfTabs({
      typeCounts: context.typeCounts,
      seriesCount: context.seriesCount,
      layout: context.library.shelfLayout,
      linkParams: state.linkParams,
      current: state.currentTab,
      openShelf: state.shelf ? { id: state.shelf.id, name: state.shelf.name, count: state.shelf.count } : undefined,
    });

    return { state, tabs };
  }, [context, choices]);

  function update(patch: Partial<LibraryChoices>) {
    setOverrides((current) => ({ ...current, ...patch }));

    const saved: Parameters<typeof saveLibraryPreferences>[0] = {};

    if (patch.view !== undefined) saved.view = patch.view;
    if (patch.sort !== undefined) saved.sort = patch.sort;
    if (patch.status !== undefined) saved.status = patch.status;
    if (patch.hideSeries !== undefined) saved.hideSeries = patch.hideSeries;
    if (patch.grouped !== undefined) saved.shelves = patch.grouped;

    if (Object.keys(saved).length > 0) saveLibraryPreferences(saved).catch(() => {});
  }

  /* "Limpar tudo" da gaveta: sem busca, todos os status, com as séries. */
  function clearFilters() {
    update({ q: "", status: null, hideSeries: false });
  }

  return { choices, resolved, update, clearFilters };
}
