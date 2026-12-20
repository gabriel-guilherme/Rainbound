import { expo } from "@better-auth/expo";
import { bearer } from "better-auth/plugins";

import { createAuth } from "@rainbound/core/auth/server/auth";

import { env } from "./env";

/*
 * Better Auth da API: a configuração do core com o `bearer` (token no
 * Authorization) e o `expo` (login do app, que manda a origem no cabeçalho
 * expo-origin). Fora de produção, aceita também o Expo Go (exp://).
 */
export const auth = createAuth([bearer(), expo()], {
  trustedOrigins: ["rainbound://", ...(env.isProduction ? [] : ["exp://", "exp://**"])],
});
