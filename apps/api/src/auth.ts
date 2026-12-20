import { createAuth } from "@rainbound/core/auth/server/auth";

/* Better Auth da API: a configuração do core (sessão por cookie, repassado pelo site). */
export const auth = createAuth();
