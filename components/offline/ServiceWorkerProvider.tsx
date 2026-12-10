"use client";

import { SerwistProvider } from "@serwist/turbopack/react";
import { useEffect, type ReactNode } from "react";

import { listenForInstallPrompt } from "@/lib/offline/install";
import { flushOfflineQueue } from "@/lib/offline/queue";

const REGISTER_OPTIONS = { type: "classic" } as const;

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
 *   enquanto se edita); para testar, `npm run build && npm start`.
 */
export default function ServiceWorkerProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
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
