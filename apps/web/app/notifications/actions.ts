"use server";

import { NotificationPageSchema } from "@rainbound/core/notifications/contracts";

import { apiRequest } from "@/lib/api/server";

/* Notificações (painel do sino e /notificacoes): repassam à API (/v1/notifications). */

export async function loadNotifications(cursor: unknown = null) {
  return apiRequest("/v1/notifications", {
    query: { before: typeof cursor === "string" ? cursor : undefined },
    schema: NotificationPageSchema,
  });
}

export async function markNotificationsRead() {
  await apiRequest("/v1/notifications/read", { method: "POST" });
}
