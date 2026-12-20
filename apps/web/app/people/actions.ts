"use server";

import type { getFollowingFeed } from "@rainbound/core/social/server/feed";
import type { searchPeople } from "@rainbound/core/social/server/peopleSearch";
import type {
  addActivityComment,
  deleteActivityComment,
  listActivityComments,
  toggleCommentLike,
} from "@rainbound/core/social/server/activityComments";
import type { toggleActivityLike } from "@rainbound/core/social/server/activitySocial";

import { apiRequest, apiRequestOrNull } from "@/lib/api/server";

/*
 * Pessoas e atividade: busca, atividade de quem você segue, curtidas e
 * comentários. Repassam à API (/v1/people, /v1/feed, /v1/activities,
 * /v1/comments); a tela atualiza sozinha, sem recarregar a página.
 * Atividade ou comentário que não dá para ver (404 na API) volta como null,
 * como antes.
 */

type Result<F extends (...args: never[]) => unknown> = Awaited<ReturnType<F>>;

const activityPath = (key: unknown) => `/v1/activities/${encodeURIComponent(String(key))}`;

export async function loadPeople(query: unknown, offset: unknown) {
  const start = typeof offset === "number" && Number.isInteger(offset) && offset >= 0 ? offset : 0;

  return apiRequest<Result<typeof searchPeople>>("/v1/people", {
    query: { q: typeof query === "string" ? query : "", offset: start },
  });
}

export async function loadFeed(cursor: unknown) {
  return apiRequest<Result<typeof getFollowingFeed>>("/v1/feed", {
    query: { before: typeof cursor === "string" ? cursor : undefined },
  });
}

export async function toggleLike(key: unknown) {
  return apiRequestOrNull<NonNullable<Result<typeof toggleActivityLike>>>(`${activityPath(key)}/like`, { method: "POST" });
}

export async function loadComments(key: unknown) {
  return apiRequestOrNull<NonNullable<Result<typeof listActivityComments>>>(`${activityPath(key)}/comments`);
}

export async function postComment(key: unknown, body: unknown, replyTo?: unknown) {
  return apiRequestOrNull<NonNullable<Result<typeof addActivityComment>>>(`${activityPath(key)}/comments`, {
    method: "POST",
    json: { body: String(body ?? ""), replyTo: typeof replyTo === "number" ? replyTo : null },
  });
}

export async function toggleCommentLikeAction(id: unknown) {
  return apiRequestOrNull<NonNullable<Result<typeof toggleCommentLike>>>(`/v1/comments/${Number(id)}/like`, { method: "POST" });
}

export async function removeComment(id: unknown) {
  const { deleted } = await apiRequest<{ deleted: Result<typeof deleteActivityComment> }>(`/v1/comments/${Number(id)}`, {
    method: "DELETE",
  });

  return deleted;
}
