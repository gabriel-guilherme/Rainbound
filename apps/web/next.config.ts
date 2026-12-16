import path from "node:path";

import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";

import { COVER_HOSTS } from "@rainbound/core/books/covers";

/*
 * O .env fica na raiz do monorepo, não em apps/web (onde o Next procura).
 * Sem o arquivo (Vercel, CI, Docker) as variáveis já vêm do ambiente, e as
 * que já existem não são sobrescritas.
 */
const ROOT_DIR = path.resolve(process.cwd(), "../..");
try {
  process.loadEnvFile(path.join(ROOT_DIR, ".env"));
} catch {
  // Sem .env na raiz.
}

/*
 * Cabeçalhos de segurança em todas as respostas. Moldura só no próprio
 * site (o iframe do EPUB é do mesmo endereço): outro site não consegue pôr
 * o Rainbound numa moldura para enganar cliques (clickjacking).
 * X-Frame-Options repete isso para navegadores antigos. HSTS só em
 * produção (no dev é http://localhost).
 */
const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]
    : []),
];

const nextConfig: NextConfig = {
  /* Pacotes do monorepo são TypeScript sem build: o Next compila junto. */
  transpilePackages: ["@rainbound/db", "@rainbound/core", "@rainbound/contracts"],
  turbopack: { root: ROOT_DIR },
  /*
   * Dev no Docker (docker-compose.yml define WATCHPACK_POLLING): a pasta do
   * Windows montada no contêiner não avisa quando um arquivo muda, e sem
   * polling o Turbopack segue servindo o código antigo. Fora do Docker (e
   * na Vercel) a variável não existe e nada muda.
   */
  ...(process.env.WATCHPACK_POLLING ? { watchOptions: { pollIntervalMs: 1000 } } : {}),
  experimental: {
    serverActions: {
      // Arquivos de livro vão direto ao Supabase; aqui só passam campos e a capa
      // comprimida. Fica abaixo do limite de ~4,5 MB da Vercel.
      bodySizeLimit: "4mb",
      allowedOrigins: [
        "localhost:3000",
        "127.0.0.1:3000",
        "*.devtunnels.ms",
        "*.app.github.dev",
      ],
    },
  },
  /*
   * O admin saiu de /admin/pedidos para /admin (agora com abas). A query
   * (?aba=...) é repassada. O Início (/dashboard) virou parte da home.
   */
  async redirects() {
    return [
      { source: "/admin/pedidos", destination: "/admin", permanent: true },
      { source: "/dashboard", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      /* Service worker (app/sw.ts): o navegador confere a versão nova a cada visita. */
      { source: "/serwist/:path*", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  images: {
    /* Lista em lib/books/covers.ts (também filtra o coverUrl dos formulários). */
    remotePatterns: COVER_HOSTS.map((host) => ({ ...host })),
  },
};

/* withSerwist: deixa o esbuild (que monta o service worker) fora do bundle do servidor. */
export default withSerwist(nextConfig);
