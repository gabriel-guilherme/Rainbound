import type { WidgetId } from "./dashboardLayout";

/*
 * Widgets da última atualização: a home mostra um aviso até a pessoa
 * dispensar (User.preferences.seenWidgetNews guarda o `id` visto) e o
 * catálogo do editor marca estes com "Novo".
 *
 * A cada atualização com widgets novos: trocar o `id` (o aviso volta para
 * todo mundo) e a lista.
 */
export const WIDGET_NEWS: { id: string; widgets: readonly WidgetId[] } = {
  id: "2026-12-05",
  widgets: [
    "series",
    "shelves",
    "favorites",
    "notes",
    "year",
    "records",
    "authors",
    "types",
    "friends",
    "suggestions",
    "missing",
    "agenda",
    "reactions",
    "onthisday",
  ],
};

export function isNewWidget(widget: WidgetId) {
  return WIDGET_NEWS.widgets.includes(widget);
}
