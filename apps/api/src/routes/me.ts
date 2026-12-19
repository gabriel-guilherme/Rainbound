import { createRoute } from "@hono/zod-openapi";

import { MeSchema } from "@rainbound/core/auth/contracts";

import { createRouter, authErrors, json, security } from "../http/openapi";
import { requireUser } from "../http/session";

const getMe = createRoute({
  method: "get",
  path: "/me",
  tags: ["Conta"],
  summary: "Quem está logado",
  security,
  middleware: [requireUser],
  responses: { 200: json(MeSchema, "A pessoa da sessão"), ...authErrors },
});

export const meRoutes = createRouter().openapi(getMe, (c) => c.json(c.get("user"), 200));
