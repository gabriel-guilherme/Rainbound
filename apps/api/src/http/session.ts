import { createMiddleware } from "hono/factory";

import type { Me } from "@rainbound/core/auth/contracts";
import { AccountStatus, Role } from "@rainbound/db/enums";

import { auth } from "../auth";
import { ApiError } from "./errors";
import type { AppEnv } from "./types";

/*
 * Sessão de quem chama: cookie do site (o Next repassa o da pessoa) ou
 * token Bearer (app mobile). As rotas da estante exigem conta aprovada;
 * /v1/me aceita qualquer status, para o cliente saber para onde levar.
 */

async function loadUser(headers: Headers): Promise<Me | null> {
  const session = await auth.api.getSession({ headers });

  if (!session) return null;

  const { user } = session;

  return {
    id: user.id,
    username: user.displayUsername || user.username || user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    status: user.status as AccountStatus,
    role: user.role as Role,
  };
}

export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const user = await loadUser(c.req.raw.headers);

  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Faça login para continuar.");

  c.set("user", user);
  await next();
});

export const requireApprovedUser = createMiddleware<AppEnv>(async (c, next) => {
  const user = await loadUser(c.req.raw.headers);

  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Faça login para continuar.");
  if (user.status !== AccountStatus.APPROVED) {
    throw new ApiError(403, "NOT_APPROVED", "Sua conta ainda não foi aprovada.");
  }

  c.set("user", user);
  await next();
});

export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const user = await loadUser(c.req.raw.headers);

  if (!user) throw new ApiError(401, "UNAUTHENTICATED", "Faça login para continuar.");
  if (user.status !== AccountStatus.APPROVED || user.role !== Role.ADMIN) {
    throw new ApiError(403, "FORBIDDEN", "Só o admin pode fazer isso.");
  }

  c.set("user", user);
  await next();
});

/* Páginas abertas a visitantes: a pessoa só conta se a conta estiver aprovada. */
export const optionalUser = createMiddleware<AppEnv>(async (c, next) => {
  const user = await loadUser(c.req.raw.headers);

  if (user?.status === AccountStatus.APPROVED) c.set("user", user);
  await next();
});

/* Qualquer sessão, de qualquer status, se houver (ex.: denúncia de quem está com o pedido pendente). */
export const optionalAnyUser = createMiddleware<AppEnv>(async (c, next) => {
  const user = await loadUser(c.req.raw.headers);

  if (user) c.set("user", user);
  await next();
});
