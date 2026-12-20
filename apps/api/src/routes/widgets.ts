import { z } from "zod";

import { WIDGET_LOOKS } from "@rainbound/core/widgets/dashboardLayout";
import { NotFoundError } from "@rainbound/core/common/errors";
import { isLoadableWidget, loadWidgetFor, type LoadableWidgetId, type WIDGET_LOADERS } from "@rainbound/core/pages/server/widgets/index";
import { WIDGET_DATA_SCHEMAS, WidgetDataSchema } from "@rainbound/core/pages/widgetContracts";

import { endpoint } from "../http/endpoint";
import { createRouter } from "../http/openapi";
import { requestTimeZone } from "../http/timeZone";

/*
 * Widgets do Início e do perfil: os dados de um widget de uma pessoa. O dono
 * vê tudo; os outros, só perfis públicos e sem os livros privados.
 */

export const widgetRoutes = createRouter();

/* Cada carregador do core cabe no contrato do seu widget: um mudar sem o outro quebra a compilação. */
type LoaderFitsContract = {
  [K in LoadableWidgetId]: Awaited<ReturnType<(typeof WIDGET_LOADERS)[K]>> extends z.input<(typeof WIDGET_DATA_SCHEMAS)[K]> ? true : false;
};
({}) as LoaderFitsContract satisfies Record<LoadableWidgetId, true>;

endpoint(widgetRoutes, {
  method: "get",
  path: "/users/{userId}/widgets/{widget}",
  tags: ["Widgets"],
  summary: "Dados de um widget (status, reading, queue, streak, year...)",
  params: z.object({
    userId: z.string().min(1).meta({ param: { name: "userId", in: "path" } }),
    widget: z.string().min(1).meta({ param: { name: "widget", in: "path" }, example: "reading" }),
  }),
  query: z.object({
    variant: z.enum(["wide", "tall"]).optional(),
    look: z.enum(WIDGET_LOOKS).optional(),
  }),
  response: WidgetDataSchema,
  handler: ({ user, params, query, c }) => {
    if (!isLoadableWidget(params.widget)) throw new NotFoundError("Widget não encontrado.");

    return loadWidgetFor({
      id: params.widget,
      ownerId: params.userId,
      viewerId: user.id,
      viewerTimeZone: requestTimeZone(c),
      variant: query.variant ?? "wide",
      look: query.look ?? "cover",
    });
  },
});
