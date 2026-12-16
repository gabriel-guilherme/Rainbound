"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import { useEffect, type ReactNode } from "react";

import { listenForInstallPrompt } from "@/lib/offline/install";
import { flushOfflineQueue } from "@/lib/offline/queue";

const REGISTER_OPTIONS = { type: "classic" } as const;

/* Caches do service worker (app/sw.ts e o precache do Serwist). Os livros baixados ficam em outro. */
const SW_CACHE_NAMES = ["next-static", "covers"];
const SW_CACHE_PREFIX = "serwist-";

/*
 * Em desenvolvimento, tira o service worker que tenha ficado de um build de
 * produção aberto no mesmo endereço (ex.: pelo devtunnels) e os caches
 * dele: ele serviria o código antigo de /_next/static (em dev os nomes não
 * mudam).
 */
async function removeLeftoverServiceWorker() {
  const registrations = (await navigator.serviceWorker?.getRegistrations()) ?? [];

  await Promise.all(registrations.map((registration) => registration.unregister()));

  if (typeof caches === "undefined") return;

  const names = await caches.keys();

  await Promise.all(
    names
      .filter((name) => SW_CACHE_NAMES.includes(name) || name.startsWith(SW_CACHE_PREFIX))
      .map((name) => caches.delete(name)),
  );

  /* A página atual ainda veio do service worker antigo: recarrega uma vez, já sem ele. */
  if (registrations.length > 0) window.location.reload();
}

/*
 * Registra o service worker (app/sw.ts, servido em /serwist/sw.js) e
 * cuida do que roda em todo o site: guardar o aviso de "dá para instalar"
 * e subir as leituras feitas offline quando a internet volta.
 *
 * - `cacheOnNavigation` desligado: o Serwist guardaria cada página
 *   visitada, com os dados da pessoa.
 * - `reloadOnOnline` desligado: recarregar no meio da leitura perderia o lugar.
 * - `type: "classic"`: o arquivo montado não tem import/export, e o
 *   registro como módulo falha em navegadores sem suporte a isso.
 * - Em desenvolvimento não registra (o service worker serviria código velho
 *   enquanto se edita) e remove o que tenha sobrado de um build de produção
 *   no mesmo endereço; para testar, `npm run build && npm start`.
 */
export default function ServiceWorkerProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      removeLeftoverServiceWorker().catch((error: unknown) => {
        console.warn("Não foi possível remover o service worker antigo:", error);
      });
    }

    listenForInstallPrompt();

    const sync = () => {
      if (navigator.onLine) void flushOfflineQueue();
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };

    sync();
    window.addEventListener("online", sync);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("online", sync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <SerwistProvider
      swUrl="/serwist/sw.js"
      disable={process.env.NODE_ENV === "development"}
      cacheOnNavigation={false}
      reloadOnOnline={false}
      options={REGISTER_OPTIONS}
    >
      {children}
    </SerwistProvider>
  );
}
