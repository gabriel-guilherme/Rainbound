import { apiRequest } from "@/lib/api/server";

import type { WidgetProps } from "./types";

/*
 * Dados de um widget pela API (/v1/users/{dono}/widgets/{id}). A API confere
 * quem pode ver (o dono, ou qualquer um com o perfil público) e decide se
 * quem vê é o dono; o tipo vem do carregador do core (packages/core/src/widgets).
 */
export function loadWidgetData<F extends (...args: never[]) => Promise<unknown>>(
  id: string,
  { variant, look, owner }: WidgetProps,
): Promise<Awaited<ReturnType<F>>> {
  return apiRequest<Awaited<ReturnType<F>>>(`/v1/users/${encodeURIComponent(owner.id)}/widgets/${id}`, {
    query: { variant, look },
  });
}
