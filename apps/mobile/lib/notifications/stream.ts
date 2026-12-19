import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { apiFetch } from "../api";
import { API_URL } from "../config";

const RETRY_BASE_MS = 2_000;
const RETRY_MAX_MS = 60_000;
/* O texto recebido só cresce: de tempos em tempos a conexão é refeita do zero. */
const RECYCLE_MS = 20 * 60_000;

/*
 * Abre o canal SSE da API e chama `onEvent` com o nome de cada evento. O
 * React Native não tem EventSource; o XMLHttpRequest entrega a resposta aos
 * pedaços (onprogress), e cada bloco terminado em linha em branco é um
 * evento. Devolve a função que fecha a conexão.
 */
function openStream(url: string, onEvent: (name: string) => void, onClose: () => void) {
  const xhr = new XMLHttpRequest();
  let seen = 0;
  let buffer = "";
  let closed = false;

  function finish() {
    if (closed) return;
    closed = true;
    onClose();
  }

  xhr.onprogress = () => {
    buffer += xhr.responseText.slice(seen);
    seen = xhr.responseText.length;

    let end = buffer.indexOf("\n\n");

    while (end >= 0) {
      const block = buffer.slice(0, end);
      const name = /^event: ?(.+)$/m.exec(block)?.[1]?.trim();

      buffer = buffer.slice(end + 2);
      if (name) onEvent(name);
      end = buffer.indexOf("\n\n");
    }
  };
  xhr.onerror = finish;
  xhr.onreadystatechange = () => {
    if (xhr.readyState === XMLHttpRequest.DONE) finish();
  };

  xhr.open("GET", url);
  xhr.setRequestHeader("Accept", "text/event-stream");
  xhr.send();

  return () => {
    closed = true;
    xhr.abort();
  };
}

/*
 * Notificações em tempo real no app, pelo mesmo canal do site: pede um
 * ticket curto (POST /v1/notifications/stream-ticket, com a sessão do
 * aparelho) e abre /v1/notifications/stream. Chama `onChange` quando as
 * notificações mudam e ao (re)conectar. Fecha com o app em segundo plano e
 * reabre ao voltar; caiu, tenta de novo esperando mais a cada falha.
 * `enabled`: só com a conta aprovada (o ticket exige).
 */
export function useNotificationStream(onChange: () => void, enabled = true) {
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!enabled) return;

    let close: (() => void) | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let recycle: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let running = AppState.currentState === "active";

    function schedule() {
      if (!running) return;

      clearTimeout(retry);
      retry = setTimeout(() => void connect(), Math.min(RETRY_BASE_MS * 2 ** failures, RETRY_MAX_MS));
      failures += 1;
    }

    function disconnect() {
      clearTimeout(retry);
      clearTimeout(recycle);
      close?.();
      close = null;
    }

    async function connect() {
      if (!running || close) return;

      try {
        const { ticket } = await apiFetch<{ ticket: string }>("/v1/notifications/stream-ticket", { method: "POST" });

        if (!running) return;

        close = openStream(
          `${API_URL}/v1/notifications/stream?ticket=${encodeURIComponent(ticket)}`,
          (name) => {
            if (name === "ready") failures = 0;
            if (name === "ready" || name === "notifications") onChangeRef.current();
          },
          () => {
            close = null;
            clearTimeout(recycle);
            schedule();
          },
        );

        recycle = setTimeout(() => {
          disconnect();
          void connect();
        }, RECYCLE_MS);
      } catch {
        schedule();
      }
    }

    const subscription = AppState.addEventListener("change", (next) => {
      running = next === "active";

      if (running) {
        failures = 0;
        void connect();
      } else {
        disconnect();
      }
    });

    void connect();

    return () => {
      running = false;
      subscription.remove();
      disconnect();
    };
  }, [enabled]);
}
