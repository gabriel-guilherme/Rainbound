"use server";

import { getApprovedUserId } from "@/lib/auth/session";
import { getFollowingFeed } from "@/lib/profile/feed";
import {
  addActivityComment,
  deleteActivityComment,
  listActivityComments,
  toggleCommentLike,
} from "@/lib/reading/activityComments";
import { toggleActivityLike } from "@/lib/reading/activitySocial";
import { normalizePeopleQuery } from "@/lib/profile/rules";
import { searchPeople } from "@/lib/profile/search";
import { getTimeZone, todayIn } from "@/lib/streak/server";

export async function loadPeople(query: unknown, offset: unknown) {
  const viewerId = await getApprovedUserId();
  const start = typeof offset === "number" && Number.isInteger(offset) && offset >= 0 ? offset : 0;

  return searchPeople(normalizePeopleQuery(query), viewerId, start);
}

export async function loadFeed(cursor: unknown) {
  const viewerId = await getApprovedUserId();
  const before = typeof cursor === "string" ? new Date(cursor) : null;

  return getFollowingFeed(
    viewerId,
    todayIn(await getTimeZone()),
    before && !Number.isNaN(before.getTime()) ? before : null,
  );
}

/* Curtidas e comentários das atividades (lib/reading/activitySocial.ts). */

export async function toggleLike(key: unknown) {
  return toggleActivityLike(await getApprovedUserId(), key);
}

export async function loadComments(key: unknown) {
  return listActivityComments(await getApprovedUserId(), key);
}

export async function postComment(key: unknown, body: unknown, replyTo?: unknown) {
  return addActivityComment(await getApprovedUserId(), key, body, replyTo);
}

export async function toggleCommentLikeAction(id: unknown) {
  return toggleCommentLike(await getApprovedUserId(), id);
}

export async function removeComment(id: unknown) {
  return deleteActivityComment(await getApprovedUserId(), id);
}
