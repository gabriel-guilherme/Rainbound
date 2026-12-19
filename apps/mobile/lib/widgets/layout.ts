import { useEffect, useSyncExternalStore } from "react";

import {
  DASHBOARD_LAYOUT_COOKIE,
  DEFAULT_DASHBOARD_LAYOUT,
  MAX_WIDGETS_PER_TAB,
  parseDashboardLayout,
  readDashboardLayout,
  type DashboardArea,
  type DashboardLayout,
  type DashboardTab,
  type WidgetId,
  type WidgetLook,
} from "@rainbound/core/dashboardLayout";

import { persistedValue } from "../storage";

/*
 * Arrumação dos widgets do Início, guardada no aparelho (no site é um
 * cookie por aparelho; aqui, o AsyncStorage com o mesmo formato e a mesma
 * validação do core). Valor estranho ou ausente: a arrumação padrão.
 */
const layoutStore = persistedValue<DashboardLayout>(DASHBOARD_LAYOUT_COOKIE, (raw) => readDashboardLayout(raw ?? undefined));

export function useDashboardLayout() {
  useEffect(() => {
    void layoutStore.load();
  }, []);

  return useSyncExternalStore(layoutStore.subscribe, layoutStore.get);
}

/* Onde um widget está: o carrossel e a aba. */
export type WidgetPlace = { area: DashboardArea; tabId: string; widget: WidgetId };

function updateTab(layout: DashboardLayout, area: DashboardArea, tabId: string, change: (tab: DashboardTab) => DashboardTab) {
  return { ...layout, [area]: layout[area].map((tab) => (tab.id === tabId ? change(tab) : tab)) };
}

/* Tira o widget da aba, junto com o visual escolhido para ele. */
function withoutWidget(tab: DashboardTab, widget: WidgetId): DashboardTab {
  const looks = { ...tab.looks };

  delete looks[widget];

  return {
    ...tab,
    widgets: tab.widgets.filter((id) => id !== widget),
    looks: Object.keys(looks).length > 0 ? looks : undefined,
  };
}

/* Abas que podem receber o widget: com espaço e sem ele. */
export function tabsThatFit(layout: DashboardLayout, widget: WidgetId) {
  return (["top", "bottom"] as const).flatMap((area) =>
    layout[area]
      .filter((tab) => tab.widgets.length < MAX_WIDGETS_PER_TAB && !tab.widgets.includes(widget))
      .map((tab) => ({ area, tab })),
  );
}

export const layoutActions = {
  setLook({ area, tabId, widget }: WidgetPlace, look: WidgetLook) {
    layoutStore.set(updateTab(layoutStore.get(), area, tabId, (tab) => ({ ...tab, looks: { ...tab.looks, [widget]: look } })));
  },

  remove({ area, tabId, widget }: WidgetPlace) {
    layoutStore.set(updateTab(layoutStore.get(), area, tabId, (tab) => withoutWidget(tab, widget)));
  },

  /* Grava a arrumação do editor (já conferida: o que não passa vira a padrão). */
  save(layout: DashboardLayout) {
    layoutStore.set(parseDashboardLayout(layout) ?? DEFAULT_DASHBOARD_LAYOUT);
  },

  /* Volta à arrumação padrão (o "Restaurar padrão" do editor do site). */
  reset() {
    layoutStore.set(DEFAULT_DASHBOARD_LAYOUT);
  },

  /* Leva o widget para outra aba (de qualquer carrossel), com o visual que ele tinha. */
  move(from: WidgetPlace, to: { area: DashboardArea; tabId: string }) {
    const layout = layoutStore.get();
    const look = layout[from.area].find((tab) => tab.id === from.tabId)?.looks?.[from.widget];
    const removed = updateTab(layout, from.area, from.tabId, (tab) => withoutWidget(tab, from.widget));

    layoutStore.set(
      updateTab(removed, to.area, to.tabId, (tab) =>
        tab.widgets.length >= MAX_WIDGETS_PER_TAB || tab.widgets.includes(from.widget)
          ? tab
          : {
              ...tab,
              widgets: [...tab.widgets, from.widget],
              looks: look ? { ...tab.looks, [from.widget]: look } : tab.looks,
            },
      ),
    );
  },
};

/* Ao sair da conta: volta à arrumação padrão. */
export function clearDashboardLayout() {
  return layoutStore.clear();
}
