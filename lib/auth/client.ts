"use client";

import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/*
 * Cliente do Better Auth no navegador (login, cadastro, sair). Fala com a
 * rota /api/auth/[...all], que aplica o limite de tentativas.
 */
export const authClient = createAuthClient({
  plugins: [usernameClient()],
});

export { describeAuthError } from "./errors";
