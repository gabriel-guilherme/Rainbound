import { bearer } from "better-auth/plugins";

import { createAuth } from "@rainbound/core/auth/server/auth";

/*
 * Better Auth da API: a configuração do core com o `bearer` (token no
 * Authorization, para clientes fora do navegador).
 */
export const auth = createAuth([bearer()]);
