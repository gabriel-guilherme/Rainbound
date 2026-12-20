import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";

import { auth } from "./auth";
import { env } from "./env";
import { appVersionGuard } from "./http/appVersion";
import { clientIp, withClientIp } from "./http/clientIp";
import { csrfGuard } from "./http/csrf";
import { errorBody, handleError } from "./http/errors";
import type { AppEnv } from "./http/types";
import { v1Routes } from "./routes";

/*
 * API do Rainbound (Hono). Versionada em /v1: o app mobile instalado pode
 * ficar meses numa versão antiga, então mudança que quebra contrato vai
 * para /v2. Documentação OpenAPI em /v1/openapi.json.
 *
 * Login, cadastro e sessão são os endpoints do Better Auth em /api/auth/*.
 */

const API_VERSION = "1.0.0";

export function createApp() {
  const app = new OpenAPIHono<AppEnv>();

  app.use(logger());
  app.use(secureHeaders());
  app.use(
    "*",
    cors({
      origin: env.webOrigins,
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization", "X-Time-Zone"],
      allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
      exposeHeaders: ["set-auth-token"],
      maxAge: 600,
    }),
  );

  app.use(clientIp);

  app.get("/health", (c) => c.json({ ok: true }));

  app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(withClientIp(c.req.raw, c.get("clientIp"))));

  app.use("/v1/*", appVersionGuard(env.appMinVersion));
  app.use("/v1/*", csrfGuard(env.webOrigins));

  for (const routes of v1Routes) app.route("/v1", routes);

  app.openAPIRegistry.registerComponent("securitySchemes", "cookieAuth", {
    type: "apiKey",
    in: "cookie",
    name: "better-auth.session_token",
    description: "Cookie de sessão do site (em produção, com o prefixo __Secure-).",
  });
  app.openAPIRegistry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    description: "Token da sessão (cabeçalho set-auth-token do login), para o app mobile.",
  });

  app.doc31("/v1/openapi.json", {
    openapi: "3.1.0",
    info: { title: "Rainbound API", version: API_VERSION },
    servers: [{ url: "/" }],
  });

  app.notFound((c) => c.json(errorBody("NOT_FOUND", "Rota não encontrada."), 404));
  app.onError(handleError);

  return app;
}
