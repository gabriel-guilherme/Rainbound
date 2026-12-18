"use client";

import { useEffect, useRef } from "react";

/* Espera entre tentativas quando o canal cai: dobra a cada falha, até o teto. */
const RETRY_BASE_MS = 2_000;
const RETRY_MAX_MS = 60_000;

/*
 * Canal de notificações em tempo real: pede o endereço em
 * /api/notifications/stream (com um ticket curto) e abre a conexão direto
 * na API (EventSource). Chama `onChange` quando as notificações mudam e ao
 * (re)conectar, para pegar o que chegou enquanto estava fora. O
 * EventSource reconecta sozinho numa queda de rede; quando a API recusa
 * (ticket vencido, API reiniciada), pede um ticket novo, esperando mais a
 * cada falha. Sem o canal (sem PUBLIC_API_URL, ou rede que corta conexões
 * longas), `live` fica falso e quem usa segue consultando de tempos em tempos.
 */
export function useNotificationStream(onChange: () => void) {
  const live = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    let source: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let stopped = false;

    function scheduleReconnect() {
      if (stopped) return;

      const delay = Math.min(RETRY_BASE_MS * 2 ** failures, RETRY_MAX_MS);

      failures += 1;
      retry = setTimeout(() => void connect(), delay);
    }

    async function connect() {
      let url: string | undefined;

      try {
        const response = await fetch("/api/notifications/stream", { cache: "no-store" });

        if (response.status === 204) return;
        if (response.ok) url = ((await response.json()) as { url?: string }).url;
      } catch {
        /* Sem rede: tenta de novo mais tarde. */
      }

      if (stopped) return;
      if (!url) return scheduleReconnect();

      source = new EventSource(url);

      source.addEventListener("ready", () => {
        live.current = true;
        failures = 0;
        onChangeRef.current();
      });

      source.addEventListener("notifications", () => onChangeRef.current());

      source.onerror = () => {
        live.current = false;

        /* CONNECTING: o próprio EventSource tenta de novo. CLOSED: a API recusou; ticket novo. */
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          source = null;
          scheduleReconnect();
        }
      };
    }

    void connect();

    return () => {
      stopped = true;
      live.current = false;
      clearTimeout(retry);
      source?.close();
    };
  }, []);

  return live;
}
