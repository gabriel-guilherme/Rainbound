import { createMiddleware } from "hono/factory";

import { ApiError } from "./errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/*
 * Proteção contra CSRF para quem usa cookie: um pedido que muda algo e vem
 * de um navegador (que sempre manda Origin em POST/PATCH/DELETE) precisa vir
 * do próprio site. Sem Origin é chamada de servidor (o Next repassando o
 * cookie) ou do app; com Bearer não há cookie para abusar. O SameSite=Lax
 * do cookie já barra quase tudo; isto fecha o resto.
 */
export function csrfGuard(allowedOrigins: string[]) {
  return createMiddleware(async (c, next) => {
    const origin = c.req.header("origin");
    const usesBearer = c.req.header("authorization")?.startsWith("Bearer ");

    if (!SAFE_METHODS.has(c.req.method) && origin && !usesBearer && !allowedOrigins.includes(origin)) {
      throw new ApiError(403, "FORBIDDEN", "Origem não permitida.");
    }

    await next();
  });
}
