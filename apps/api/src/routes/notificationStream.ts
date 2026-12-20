import { z } from "zod";
import { streamSSE, type SSEStreamingApi } from "hono/streaming";

import { dateSchema } from "@rainbound/core/common/contracts";
import { onNotificationsChanged } from "@rainbound/core/notifications/server/events";

import { endpoint } from "../http/endpoint";
import { ApiError } from "../http/errors";
import { createRouter } from "../http/openapi";
import { createStreamTicket, readStreamTicket } from "../http/streamTicket";

/*
 * Notificações em tempo real (SSE): o navegador abre GET /v1/notifications/
 * stream?ticket=... e a API manda o evento "notifications" quando as
 * notificações da pessoa mudam (core/notifications/server/events.ts). O evento
 * não leva dado: o sino consulta a contagem de novo pelo caminho de sempre.
 * As conexões ficam na memória deste processo (a API roda numa instância
 * só; com mais de uma, os avisos precisariam passar entre elas, ex.:
 * LISTEN/NOTIFY do Postgres).
 */

export const notificationStreamRoutes = createRouter();

const tags = ["Notificações"];

/* Comentário a cada tanto, para proxies e o navegador não derrubarem a conexão parada. */
const HEARTBEAT_MS = 25_000;
/* Abas abertas por pessoa (cada uma é uma conexão). */
const MAX_STREAMS_PER_USER = 10;

const streams = new Map<string, Set<SSEStreamingApi>>();

onNotificationsChanged((userIds) => {
  for (const userId of userIds) {
    for (const stream of streams.get(userId) ?? []) {
      stream.writeSSE({ event: "notifications", data: "changed" }).catch(() => stream.abort());
    }
  }
});

endpoint(notificationStreamRoutes, {
  method: "post",
  path: "/notifications/stream-ticket",
  tags,
  summary: "Ticket para abrir o canal de notificações em tempo real (vale 2 minutos)",
  response: z.object({ ticket: z.string(), expiresAt: dateSchema }),
  handler: ({ user }) => createStreamTicket(user.id),
});

notificationStreamRoutes.openAPIRegistry.registerPath({
  method: "get",
  path: "/v1/notifications/stream",
  tags,
  summary: 'Canal de notificações em tempo real (Server-Sent Events: evento "notifications" quando mudam)',
  request: { query: z.object({ ticket: z.string() }) },
  responses: {
    200: { description: "Fluxo text/event-stream", content: { "text/event-stream": { schema: z.string() } } },
    401: { description: "Ticket inválido ou vencido" },
  },
});

notificationStreamRoutes.get("/notifications/stream", (c) => {
  const userId = readStreamTicket(c.req.query("ticket") ?? "");

  if (!userId) throw new ApiError(401, "UNAUTHENTICATED", "Ticket inválido ou vencido.");

  const own = streams.get(userId) ?? new Set<SSEStreamingApi>();

  if (own.size >= MAX_STREAMS_PER_USER) {
    throw new ApiError(429, "RATE_LIMITED", "Muitas conexões abertas.");
  }

  return streamSSE(c, async (stream) => {
    own.add(stream);
    streams.set(userId, own);

    stream.onAbort(() => {
      own.delete(stream);
      if (own.size === 0) streams.delete(userId);
    });

    await stream.writeSSE({ event: "ready", data: "ok" });

    while (!stream.aborted && !stream.closed) {
      await stream.sleep(HEARTBEAT_MS);
      await stream.write(": ping\n\n");
    }
  });
});
