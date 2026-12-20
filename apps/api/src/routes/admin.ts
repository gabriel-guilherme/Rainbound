import { z } from "zod";

import { IdParamSchema } from "@rainbound/core/common/contracts";
import {
  adjustReadingDay,
  approveRequest,
  clearReadingDay,
  clearTestStreak,
  completeReadingDay,
  rejectRequest,
  relinkWorks,
  reviewBugReport,
  reviewReport,
  seedTestStreak,
  updateStorageLimit,
} from "@rainbound/core/admin/server/commands";
import { MODERATION_ACTIONS, moderateReport } from "@rainbound/core/admin/server/moderationCommands";
import { addSeriesToShelf, addWorkToMySeries, addWorkToShelf } from "@rainbound/core/library/server/exploreCommands";

import { endpoint } from "../http/endpoint";
import { rule } from "../http/errors";
import { createRouter } from "../http/openapi";
import { requestTimeZone } from "../http/timeZone";

/*
 * Atalhos do Explorar ("Quero ler") e o admin: pedidos de acesso, espaço,
 * testes da sequência, Explorar e denúncias. Recusa da regra: 400 com a mensagem.
 */

export const adminRoutes = createRouter();
const explore = ["Explorar"];
const admin = ["Admin"];

const FormFields = z.record(z.string(), z.any());

const shelfShortcuts = [
  ["/explore/want-to-read", '"Quero ler" de uma obra (workId)', addWorkToShelf],
  ["/explore/series-to-shelf", '"+ Série na estante" (workSeriesId)', addSeriesToShelf],
  ["/explore/add-to-my-series", "Põe uma obra numa série da pessoa (workId, seriesId, volumeNumber)", addWorkToMySeries],
] as const;

for (const [path, summary, run] of shelfShortcuts) {
  endpoint(adminRoutes, {
    method: "post",
    path,
    tags: explore,
    summary,
    body: FormFields,
    multipart: true,
    response: z.unknown(),
    handler: async ({ user, formData }) => rule(await run(user.id, formData!)),
  });
}

const UserParamSchema = z.object({
  userId: z.string().min(1).meta({ param: { name: "userId", in: "path" } }),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/requests/{userId}/approve",
  tags: admin,
  access: "admin",
  summary: "Aprova um pedido de acesso",
  params: UserParamSchema,
  handler: ({ user, params }) => approveRequest(user.id, params.userId),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/requests/{userId}/reject",
  tags: admin,
  access: "admin",
  summary: "Recusa um pedido de acesso",
  params: UserParamSchema,
  handler: ({ user, params }) => rejectRequest(user.id, params.userId),
});

endpoint(adminRoutes, {
  method: "put",
  path: "/admin/users/{userId}/storage-limit",
  tags: admin,
  access: "admin",
  summary: "Limite de espaço de uma conta (MB; null volta ao padrão)",
  params: UserParamSchema,
  body: z.object({ limitMb: z.number().int().nullable() }),
  response: z.unknown(),
  handler: async ({ params, body }) => rule(await updateStorageLimit(params.userId, body.limitMb)),
});

const DayInput = z.object({ date: z.string(), minutes: z.number().int().optional() });

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/streak/day/adjust",
  tags: admin,
  access: "admin",
  summary: "Testes da sequência: soma minutos num dia",
  body: DayInput,
  handler: ({ user, body, c }) => adjustReadingDay(user.id, requestTimeZone(c), body.date, body.minutes ?? 0),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/streak/day/complete",
  tags: admin,
  access: "admin",
  summary: "Testes da sequência: completa a meta de um dia",
  body: DayInput,
  handler: ({ user, body, c }) => completeReadingDay(user.id, requestTimeZone(c), body.date),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/streak/day/clear",
  tags: admin,
  access: "admin",
  summary: "Testes da sequência: zera um dia",
  body: DayInput,
  handler: ({ user, body, c }) => clearReadingDay(user.id, requestTimeZone(c), body.date),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/streak/seed",
  tags: admin,
  access: "admin",
  summary: "Testes da sequência: cria uma sequência de N dias",
  body: z.object({ days: z.number().int(), includeToday: z.boolean() }),
  handler: ({ user, body, c }) => seedTestStreak(user.id, requestTimeZone(c), body.days, body.includeToday),
});

endpoint(adminRoutes, {
  method: "delete",
  path: "/admin/streak",
  tags: admin,
  access: "admin",
  summary: "Testes da sequência: apaga os dias do admin",
  handler: ({ user }) => clearTestStreak(user.id),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/works/relink",
  tags: admin,
  access: "admin",
  summary: "Religa todos os livros às obras do Explorar",
  handler: () => relinkWorks(),
});

const ReviewInput = z.object({
  status: z.string(),
  adminNote: z.string().optional(),
  target: z.string().optional(),
});

endpoint(adminRoutes, {
  method: "put",
  path: "/admin/bug-reports/{id}",
  tags: admin,
  access: "admin",
  summary: "Revisa um relato de bug (status e nota)",
  params: IdParamSchema,
  body: ReviewInput,
  response: z.unknown(),
  handler: async ({ params, body }) => rule(await reviewBugReport(params.id, body)),
});

endpoint(adminRoutes, {
  method: "put",
  path: "/admin/reports/{id}",
  tags: admin,
  access: "admin",
  summary: "Revisa uma denúncia (status, nota e conta denunciada)",
  params: IdParamSchema,
  body: ReviewInput,
  response: z.unknown(),
  handler: async ({ params, body }) => rule(await reviewReport(params.id, body)),
});

endpoint(adminRoutes, {
  method: "post",
  path: "/admin/reports/{id}/moderate",
  tags: admin,
  access: "admin",
  summary: "Ferramenta de remoção (arquivo, capa, comentário, perfil, suspensão)",
  params: IdParamSchema,
  body: z.object({ action: z.enum(MODERATION_ACTIONS), target: z.union([z.string(), z.number()]) }),
  handler: ({ params, body }) => moderateReport(params.id, body.action, body.target),
});
