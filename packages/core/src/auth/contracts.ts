import { z } from "zod";

import { AccountStatus, Role } from "../common/enums";

/*
 * Contratos da API da sessão (quem está logado).
 */

/* Quem está logado (sessão do cookie ou token Bearer). */
export const MeSchema = z
  .object({
    id: z.string(),
    username: z.string(),
    email: z.string(),
    emailVerified: z.boolean(),
    status: z.enum(AccountStatus),
    role: z.enum(Role),
  })
  .meta({ id: "Me" });

export type Me = z.infer<typeof MeSchema>;
