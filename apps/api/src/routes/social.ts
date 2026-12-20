import { z } from "zod";

import { IdParamSchema } from "@rainbound/core/common/contracts";
import { NotificationPageSchema } from "@rainbound/core/notifications/contracts";
import { ActivityCommentSchema, FeedPageSchema, LikeResultSchema, PeoplePageSchema } from "@rainbound/core/social/contracts";
import { countUnread, listNotificationGroups, markAllRead } from "@rainbound/core/notifications/server/notifications";
import { getFollowingFeed } from "@rainbound/core/social/server/feed";
import { normalizePeopleQuery } from "@rainbound/core/profile/rules";
import { searchPeople } from "@rainbound/core/social/server/peopleSearch";
import {
  addActivityComment,
  deleteActivityComment,
  listActivityComments,
  toggleCommentLike,
} from "@rainbound/core/social/server/activityComments";
import { toggleActivityLike } from "@rainbound/core/social/server/activitySocial";
import { todayIn } from "@rainbound/core/streak/server/streak";

import { endpoint } from "../http/endpoint";
import { found } from "../http/errors";
import { createRouter } from "../http/openapi";
import { requestTimeZone } from "../http/timeZone";

/*
 * Social: busca de pessoas, atividade de quem você segue, curtidas e
 * comentários das atividades, e as notificações. Atividade ou comentário que
 * quem pede não pode ver (ou não existe): 404.
 */

export const socialRoutes = createRouter();
const people = ["Pessoas"];
const activity = ["Atividade"];
const notifications = ["Notificações"];

const KeyParamSchema = z.object({
  key: z.string().min(1).max(200).meta({ param: { name: "key", in: "path" }, example: "finished:42" }),
});

const CursorQuerySchema = z.object({
  before: z.string().optional().meta({ description: "Instante (ISO) do item mais antigo já mostrado" }),
});

function parseCursor(value: string | undefined) {
  const date = value ? new Date(value) : null;

  return date && !Number.isNaN(date.getTime()) ? date : null;
}

endpoint(socialRoutes, {
  method: "get",
  path: "/people",
  tags: people,
  summary: "Busca de pessoas (nome ou @usuário)",
  query: z.object({ q: z.string().optional(), offset: z.coerce.number().int().min(0).optional() }),
  response: PeoplePageSchema,
  handler: ({ user, query }) => searchPeople(normalizePeopleQuery(query.q ?? ""), user.id, query.offset ?? 0),
});

endpoint(socialRoutes, {
  method: "get",
  path: "/feed",
  tags: people,
  summary: "Atividade de quem você segue (e a sua), da mais nova para a mais antiga",
  query: CursorQuerySchema,
  response: FeedPageSchema,
  handler: ({ user, query, c }) =>
    getFollowingFeed(user.id, todayIn(requestTimeZone(c)), parseCursor(query.before)),
});

endpoint(socialRoutes, {
  method: "post",
  path: "/activities/{key}/like",
  tags: activity,
  summary: "Curte ou descurte uma atividade",
  params: KeyParamSchema,
  response: LikeResultSchema,
  handler: async ({ user, params }) => found(await toggleActivityLike(user.id, params.key), "Atividade não encontrada."),
});

endpoint(socialRoutes, {
  method: "get",
  path: "/activities/{key}/comments",
  tags: activity,
  summary: "Comentários de uma atividade",
  params: KeyParamSchema,
  response: z.array(ActivityCommentSchema),
  handler: async ({ user, params }) =>
    found(await listActivityComments(user.id, params.key), "Atividade não encontrada."),
});

endpoint(socialRoutes, {
  method: "post",
  path: "/activities/{key}/comments",
  tags: activity,
  summary: "Comenta numa atividade (ou responde um comentário, com replyTo)",
  params: KeyParamSchema,
  body: z.object({ body: z.string(), replyTo: z.number().int().nullable().optional() }).meta({ id: "CommentInput" }),
  response: ActivityCommentSchema,
  handler: async ({ user, params, body }) =>
    found(
      await addActivityComment(user.id, params.key, body.body, body.replyTo ?? null),
      "Atividade não encontrada (ou comentário vazio).",
    ),
});

endpoint(socialRoutes, {
  method: "post",
  path: "/comments/{id}/like",
  tags: activity,
  summary: "Curte ou descurte um comentário",
  params: IdParamSchema,
  response: LikeResultSchema,
  handler: async ({ user, params }) => found(await toggleCommentLike(user.id, params.id), "Comentário não encontrado."),
});

endpoint(socialRoutes, {
  method: "delete",
  path: "/comments/{id}",
  tags: activity,
  summary: "Apaga um comentário (quem escreveu ou o dono da atividade); devolve quantos saíram com as respostas",
  params: IdParamSchema,
  response: z.object({ deleted: z.number().int() }),
  handler: async ({ user, params }) => ({ deleted: await deleteActivityComment(user.id, params.id) }),
});

endpoint(socialRoutes, {
  method: "get",
  path: "/notifications",
  tags: notifications,
  summary: "Notificações agrupadas por dia",
  query: CursorQuerySchema,
  response: NotificationPageSchema,
  handler: ({ user, query, c }) => listNotificationGroups(user.id, requestTimeZone(c), parseCursor(query.before)),
});

endpoint(socialRoutes, {
  method: "get",
  path: "/notifications/unread",
  tags: notifications,
  summary: "Quantas notificações não lidas",
  response: z.object({ unread: z.number().int() }),
  handler: async ({ user }) => ({ unread: await countUnread(user.id) }),
});

endpoint(socialRoutes, {
  method: "post",
  path: "/notifications/read",
  tags: notifications,
  summary: "Marca todas como lidas",
  handler: ({ user }) => markAllRead(user.id),
});
