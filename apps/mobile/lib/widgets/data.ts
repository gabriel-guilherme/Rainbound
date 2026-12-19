import { useQuery, type QueryClient } from "@tanstack/react-query";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/widgets/dashboardLayout";
import { WIDGET_DATA_SCHEMAS, type WidgetData, type WidgetDataId } from "@rainbound/core/pages/widgetContracts";
import type { z } from "zod";

import { apiFetch } from "../api";
import { useMe } from "../session";

const WIDGETS_KEY = ["widgets"] as const;

/* Dados de um widget de quem está logado, pela mesma rota do site, na versão e no visual da aba. */
export function useWidgetData<W extends WidgetDataId>(widget: W, variant: WidgetVariant, look: WidgetLook) {
  const { data: me } = useMe();
  const userId = me?.id;

  return useQuery({
    queryKey: [...WIDGETS_KEY, userId, widget, variant, look],
    queryFn: () =>
      apiFetch(`/v1/users/${encodeURIComponent(userId ?? "")}/widgets/${widget}`, {
        query: { variant, look },
        schema: WIDGET_DATA_SCHEMAS[widget] as unknown as z.ZodType<WidgetData<W>>,
      }),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

/* Puxar o Início para baixo recarrega todos os widgets. */
export function refreshWidgets(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: WIDGETS_KEY });
}
