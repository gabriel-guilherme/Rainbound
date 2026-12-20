import { createMiddleware } from "hono/factory";

import { ApiError } from "./errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/*
 * Proteção contra CSRF para quem usa cookie: um pedido que muda algo e vem
 * de um navegador (que sempre manda Origin em POST/PATCH/DELETE) precisa vir
 * do próprio site. Sem Origin é chamada de servidor (o Next repassando o
 * cookie). O SameSite=Lax do cookie já barra quase tudo; isto fecha o resto.
 */
export function csrfGuard(allowedOrigins: string[]) {
  return createMiddleware(async (c, next) => {
    const origin = c.req.header("origin");

    if (!SAFE_METHODS.has(c.req.method) && origin && !allowedOrigins.includes(origin)) {
      throw new ApiError(403, "FORBIDDEN", "Origem não permitida.");
    }

    await next();
  });
}
