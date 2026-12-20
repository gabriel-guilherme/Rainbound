import { createHash } from "node:crypto";

/*
 * Peças do registro de acesso que não vão ao banco (usadas pelo
 * servidor do site, na rota /api/acesso): o cookie, o IP da requisição e a marca.
 */

export const ACCESS_COOKIE = "rainbound-access";

/* IP de quem fez a requisição (na Vercel, o primeiro do x-forwarded-for). */
export function getRequestIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();

  return forwarded || headers.get("x-real-ip") || null;
}

/* Marca do cookie: o dia (UTC) e um resumo do IP (o IP em si não vai no cookie). */
export function accessMark(ipAddress: string | null) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = createHash("sha256").update(ipAddress ?? "sem-ip").digest("hex").slice(0, 16);

  return `${day}.${ip}`;
}
