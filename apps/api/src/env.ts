import path from "node:path";

/*
 * O .env fica na raiz do monorepo. Sem o arquivo (Docker, produção) as
 * variáveis já vêm do ambiente; as que existem não são sobrescritas.
 * Importado primeiro no index.ts, antes de qualquer módulo que leia env.
 */
try {
  process.loadEnvFile(path.resolve(import.meta.dirname, "../../../.env"));
} catch {}

const DEFAULT_WEB_URL = "http://localhost:3000";

export const env = {
  port: Number(process.env.PORT) || 4000,
  /* Site (Next): origem aceita no CORS e na conferência de CSRF. */
  webOrigins: (process.env.API_CORS_ORIGINS ?? process.env.BETTER_AUTH_URL ?? DEFAULT_WEB_URL)
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),
  isProduction: process.env.NODE_ENV === "production",
  /* Segredo que só o site conhece: autoriza o IP da pessoa que ele repassa (http/clientIp.ts). */
  internalSecret: process.env.INTERNAL_API_SECRET || null,
  /* Atrás de um proxy reverso que acrescenta o IP de quem conectou ao x-forwarded-for (Caddy). */
  trustProxy: process.env.API_TRUST_PROXY === "true",
  /* Versão mínima do app (ex.: "1.2.0"): abaixo dela a API responde 426. Vazia, ninguém é barrado. */
  appMinVersion: process.env.APP_MIN_VERSION?.trim() || null,
};
