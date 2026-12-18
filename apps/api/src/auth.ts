import { expo } from "@better-auth/expo";
import { bearer } from "better-auth/plugins";

import { createAuth } from "@rainbound/core/auth/server";

import { env } from "./env";

/*
 * Better Auth da API: a configuração do core (mesmo banco, segredo e
 * cookies do site, então a sessão do site vale aqui) com o `bearer` (token
 * no cabeçalho Authorization) e o `expo` (login do app mobile: aceita a
 * origem do app, que chega no cabeçalho expo-origin). Fora de produção,
 * aceita também o Expo Go (exp://).
 */
export const auth = createAuth([bearer(), expo()], {
  trustedOrigins: ["rainbound://", ...(env.isProduction ? [] : ["exp://", "exp://**"])],
});
