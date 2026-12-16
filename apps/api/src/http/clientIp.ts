import { timingSafeEqual } from "node:crypto";

import { getConnInfo } from "@hono/node-server/conninfo";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";

import { env } from "../env";
import type { AppEnv } from "./types";

/*
 * IP de quem fez o pedido (limite de denúncias, registro de acesso, limite
 * de tentativas do login). Cabeçalho que o cliente manda não vale nada
 * sozinho, então, nesta ordem:
 *
 * 1. O site (Next) chamando pelo servidor: manda o IP da pessoa em
 *    x-client-ip junto com o segredo compartilhado (INTERNAL_API_SECRET).
 *    Sem o segredo certo, o cabeçalho é ignorado.
 * 2. Atrás de um proxy reverso que acrescenta o IP de quem conectou
 *    (Caddy na VPS; API_TRUST_PROXY=true): a última entrada do
 *    x-forwarded-for. As anteriores podem ter vindo do próprio cliente.
 * 3. Senão, o IP da conexão.
 *
 * O middleware grava o resultado em CLIENT_IP_HEADER (e tira o que o
 * cliente tenha mandado nele), que é o único cabeçalho que o Better Auth lê.
 */

export const CLIENT_IP_HEADER = "x-client-ip";
export const INTERNAL_SECRET_HEADER = "x-internal-secret";

function sameSecret(sent: string, expected: string) {
  const a = Buffer.from(sent);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

function resolveClientIp(c: Context): string | null {
  const sentSecret = c.req.header(INTERNAL_SECRET_HEADER);

  if (env.internalSecret && sentSecret && sameSecret(sentSecret, env.internalSecret)) {
    const forwarded = c.req.header(CLIENT_IP_HEADER)?.trim();

    if (forwarded) return forwarded;
  }

  if (env.trustProxy) {
    const hops = c.req.header("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
    const last = hops?.at(-1);

    if (last) return last;
  }

  try {
    return getConnInfo(c).remote.address ?? null;
  } catch {
    return null;
  }
}

/* Pedido com o IP resolvido em CLIENT_IP_HEADER e sem o segredo interno. */
export function withClientIp(request: Request, ip: string | null) {
  const headers = new Headers(request.headers);

  headers.delete(INTERNAL_SECRET_HEADER);
  headers.delete(CLIENT_IP_HEADER);
  if (ip) headers.set(CLIENT_IP_HEADER, ip);

  return new Request(request, { headers });
}

export const clientIp = createMiddleware<AppEnv>(async (c, next) => {
  c.set("clientIp", resolveClientIp(c));
  await next();
});
