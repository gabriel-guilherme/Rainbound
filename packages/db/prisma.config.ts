import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

/*
 * O .env fica na raiz do monorepo (os comandos do Prisma rodam a partir de
 * packages/db). Variável já definida (Docker, CI, Vercel) não é sobrescrita.
 */
config({ path: ["../../.env", ".env"], quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
