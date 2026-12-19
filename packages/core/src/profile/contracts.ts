import { z } from "zod";

/*
 * Contratos da API do perfil.
 */

/*
 * Recursos que aparecem em várias respostas da API (lombada de livro,
 * sequência, atividade, pessoas, notificações, itens do Explorar). Mesma
 * forma dos tipos do core: a API confere o retorno contra estes schemas na
 * compilação (endpoint.ts) e, em desenvolvimento, a cada resposta.
 */

export const AvatarSchema = z
  .object({
    colorId: z.string(),
    background: z.string(),
    foreground: z.string(),
    letter: z.string(),
  })
  .meta({ id: "Avatar" });
