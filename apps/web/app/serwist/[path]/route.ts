import { randomUUID } from "node:crypto";

import { createSerwistRoute } from "@serwist/turbopack";

import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

/*
 * Monta o service worker (app/sw.ts) no build e o serve em /serwist/sw.js.
 *
 * Precache: o código do build e, de public/, só o que o app usa sem
 * internet (ícones e a capa padrão; o som da chuva e o unrar ficam de fora).
 * A página /offline entra com a revisão do deploy: cada versão nova baixa
 * a página de novo.
 */
const revision = process.env.VERCEL_GIT_COMMIT_SHA ?? randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "app/sw.ts",
  useNativeEsbuild: true,
  globPatterns: [
    ".next/static/**/*.{js,mjs,css,woff,woff2,png,svg,jpg,jpeg,webp,ico}",
    "public/{favicon.svg,apple-touch-icon.png,icon-192.png,icon-512.png,icon-maskable-512.png,default-cover.jpg}",
  ],
  additionalPrecacheEntries: [{ url: OFFLINE_PATH, revision }],
  maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
});
