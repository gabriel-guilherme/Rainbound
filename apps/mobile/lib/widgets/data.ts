import { useQuery, type QueryClient } from "@tanstack/react-query";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { LoadableWidgetId } from "@rainbound/core/widgets/index";

import { apiFetch } from "../api";
import { useMe } from "../session";

/* O que chega em JSON: as datas do core viram texto (ISO). */
export type Jsonified<T> = T extends Date
  ? string
  : T extends readonly unknown[]
    ? { [Index in keyof T]: Jsonified<T[Index]> }
    : T extends object
      ? { [Key in keyof T]: Jsonified<T[Key]> }
      : T;

/* Os dados de um carregador do core (packages/core/src/widgets), como chegam ao app. */
export type WidgetData<Loader extends (...args: never[]) => Promise<unknown>> = Jsonified<Awaited<ReturnType<Loader>>>;

const WIDGETS_KEY = ["widgets"] as const;

/*
 * Dados de um widget de quem está logado (GET /v1/users/{id}/widgets/{widget},
 * a mesma rota do site), na versão e no visual da aba em que ele está.
 */
export function useWidgetData<Loader extends (...args: never[]) => Promise<unknown>>(
  widget: LoadableWidgetId,
  variant: WidgetVariant,
  look: WidgetLook,
) {
  const { data: me } = useMe();
  const userId = me?.id;

  return useQuery({
    queryKey: [...WIDGETS_KEY, userId, widget, variant, look],
    queryFn: () =>
      apiFetch<WidgetData<Loader>>(`/v1/users/${encodeURIComponent(userId ?? "")}/widgets/${widget}`, {
        query: { variant, look },
      }),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

/* Puxar o Início para baixo recarrega todos os widgets. */
export function refreshWidgets(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: WIDGETS_KEY });
}
