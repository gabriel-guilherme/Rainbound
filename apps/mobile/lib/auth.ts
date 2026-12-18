import { expoClient } from "@better-auth/expo/client";
import { usernameClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

import { API_URL } from "./config";

/*
 * Login do app: o Better Auth da API (/api/auth) com o plugin do Expo, que
 * guarda a sessão no armazenamento seguro do aparelho (Keychain/Keystore)
 * e a manda nas chamadas (lib/api.ts). O mesmo login do site: usuário ou
 * e-mail e senha.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({ scheme: "rainbound", storagePrefix: "rainbound", storage: SecureStore }),
    usernameClient(),
  ],
});

/* Entra por e-mail (com @) ou por nome de usuário, como no site. */
export function signIn(identifier: string, password: string) {
  const value = identifier.trim();

  return value.includes("@")
    ? authClient.signIn.email({ email: value, password })
    : authClient.signIn.username({ username: value, password });
}
