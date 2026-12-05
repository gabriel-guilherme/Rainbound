"use client";

import { inferAdditionalFields, usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { auth } from "./server";

/*
 * Cliente do Better Auth no navegador (login, cadastro, sair). Fala com a
 * rota /api/auth/[...all], que aplica o limite de tentativas.
 */
export const authClient = createAuthClient({
  /* Campos do app no cadastro (termsVersion), com os tipos do servidor. */
  plugins: [usernameClient(), inferAdditionalFields<typeof auth>()],
});

export { describeAuthError } from "./errors";
