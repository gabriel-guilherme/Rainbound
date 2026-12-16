import { forwardToApi } from "@/lib/api/proxy";

/*
 * Endpoints do Better Auth (/api/auth/sign-in/..., /sign-up/..., /sign-out),
 * que moram na API. O navegador continua falando só com o site (mesma
 * origem): o cookie de sessão fica no domínio do site, e esta rota repassa
 * pedido e resposta (com o Set-Cookie) sem mudar nada.
 */
export const GET = forwardToApi;
export const POST = forwardToApi;
