/// <reference lib="esnext" />
/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from "serwist";

import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

/*
 * Service worker do app instalável (montado pelo Serwist em
 * app/serwist/[path]/route.ts e servido em /serwist/sw.js).
 *
 * - Guarda o código do site (o precache: /_next/static, ícones e a página
 *   /offline), para o app abrir sem internet.
 * - Páginas e APIs vão sempre para a rede: nada com dados da pessoa fica
 *   no cache do service worker. Sem internet, toda página cai na /offline,
 *   que lê os livros baixados do IndexedDB (lib/offline/).
 * - Capas otimizadas (/_next/image) ficam num cache próprio. A lista
 *   offline usa a cópia guardada junto do livro baixado.
 */

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    /* Código e fontes do build: o nome muda a cada versão, então nunca envelhece. */
    {
      matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
      handler: new CacheFirst({
        cacheName: "next-static",
        plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 })],
      }),
    },
    /*
     * Capas otimizadas pelo Next (mesma origem). As de outro domínio ficam
     * de fora: a resposta opaca ocupa ~7 MB da cota cada no Chrome.
     */
    {
      matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname === "/_next/image",
      handler: new CacheFirst({
        cacheName: "covers",
        plugins: [
          new ExpirationPlugin({
            maxEntries: 300,
            maxAgeSeconds: 30 * 24 * 60 * 60,
            maxAgeFrom: "last-used",
          }),
        ],
      }),
    },
    /* Todo o resto (páginas, RSC, APIs, arquivos do R2): só a rede. */
    { matcher: () => true, handler: new NetworkOnly() },
  ],
  fallbacks: {
    entries: [
      {
        url: OFFLINE_PATH,
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();
