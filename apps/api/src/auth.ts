import { bearer } from "better-auth/plugins";

import { createAuth } from "@rainbound/core/auth/server";

/*
 * Better Auth da API: a configuração do core (mesmo banco, segredo e
 * cookies do site, então a sessão do site vale aqui) com o `bearer`, para
 * o app mobile mandar o token no cabeçalho Authorization.
 */
export const auth = createAuth([bearer()]);
