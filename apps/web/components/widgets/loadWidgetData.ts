import type { ResponseSchema } from "@rainbound/core/common/parseResponse";
import { WIDGET_DATA_SCHEMAS, type WidgetData, type WidgetDataId } from "@rainbound/core/pages/widgetContracts";

import { apiRequest } from "@/lib/api/server";

import type { WidgetProps } from "./types";

/*
 * Dados de um widget pela API (/v1/users/{dono}/widgets/{id}). A API confere
 * quem pode ver (o dono, ou qualquer um com o perfil público) e decide se
 * quem vê é o dono; o tipo vem do contrato do widget (core/pages/widgetContracts.ts).
 */
export function loadWidgetData<W extends WidgetDataId>(id: W, { variant, look, owner }: WidgetProps): Promise<WidgetData<W>> {
  return apiRequest(`/v1/users/${encodeURIComponent(owner.id)}/widgets/${id}`, {
    query: { variant, look },
    schema: WIDGET_DATA_SCHEMAS[id] as unknown as ResponseSchema<WidgetData<W>>,
  });
}
