"use client";

import { useEffect } from "react";

/* Intervalo mínimo entre chamadas da mesma aba (troca de IP é percebida em até 30 min). */
const PING_INTERVAL_MS = 30 * 60 * 1000;
const LAST_PING_KEY = "rainbound:access-ping";

function ping() {
  const last = Number(sessionStorage.getItem(LAST_PING_KEY) ?? 0);

  if (Date.now() - last < PING_INTERVAL_MS) return;

  sessionStorage.setItem(LAST_PING_KEY, String(Date.now()));
  fetch("/api/acesso", { method: "POST", keepalive: true }).catch(() => {});
}

/*
 * Avisa o servidor de que a conta está em uso (registro de acesso do dia e
 * de troca de IP, /api/acesso). Ao abrir o site e ao voltar para a aba.
 */
export default function AccessPing() {
  useEffect(() => {
    ping();

    function onVisible() {
      if (document.visibilityState === "visible") ping();
    }

    document.addEventListener("visibilitychange", onVisible);

    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return null;
}
