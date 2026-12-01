import type { NextConfig } from "next";

import { COVER_HOSTS } from "./lib/books/covers";

const nextConfig: NextConfig = {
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
  images: {
    /* Lista em lib/books/covers.ts (também filtra o coverUrl dos formulários). */
    remotePatterns: COVER_HOSTS.map((host) => ({ ...host })),
  },
};

export default nextConfig;
