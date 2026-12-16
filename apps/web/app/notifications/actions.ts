"use server";

import type { listNotificationGroups } from "@rainbound/core/notifications/server";

import { apiRequest } from "@/lib/api/server";

/* Notificações (painel do sino e /notificacoes): repassam à API (/v1/notifications). */

export async function loadNotifications(cursor: unknown = null) {
  return apiRequest<Awaited<ReturnType<typeof listNotificationGroups>>>("/v1/notifications", {
    query: { before: typeof cursor === "string" ? cursor : undefined },
  });
}

export async function markNotificationsRead() {
  await apiRequest("/v1/notifications/read", { method: "POST" });
}
