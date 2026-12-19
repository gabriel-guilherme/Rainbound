"use client";

import { inferAdditionalFields, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { createAuth } from "@rainbound/core/auth/server/auth";

/* Os tipos da configuração do servidor (a mesma da API, sem os plugins de quem roda). */
type Auth = ReturnType<typeof createAuth<[]>>;

/*
 * Cliente do Better Auth no navegador (login, cadastro, sair). Fala com a
 * rota /api/auth/[...all] do site, que repassa à API (onde fica o limite de
 * tentativas).
 */
export const authClient = createAuthClient({
  /* Campos do app no cadastro (termsVersion), com os tipos do servidor. */
  plugins: [usernameClient(), inferAdditionalFields<Auth>()],
});

export { describeAuthError } from "./errors";
