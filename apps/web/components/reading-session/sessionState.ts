/*
 * Sessão de leitura (cronômetro ou timer) no localStorage, compartilhada entre
 * o leitor e a home. As regras ficam em core/streak/session.ts; aqui só a
 * gravação. O hook está em useReadingSession.ts.
 */

import { parseSessionState, type SessionState } from "@rainbound/core/streak/session";

export {
  clampDuration,
  DEFAULT_SESSION_STATE,
  MAX_TIMER_MIN,
  MIN_TIMER_MIN,
  parseSessionState,
  TIMER_PRESETS_MIN,
  type SessionMode,
  type SessionState,
} from "@rainbound/core/streak/session";

const STORAGE_KEY = "rainbound:reading-session";

let memoryValue: string | null = null;
const listeners = new Set<() => void>();

/* Texto salvo, como está no localStorage (ou na memória, se bloqueado). */
export function readSessionRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryValue;
  }
}

export function readSessionState() {
  return parseSessionState(readSessionRaw());
}

export function writeSessionState(state: SessionState) {
  const value = JSON.stringify(state);
  memoryValue = value;

  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* Storage bloqueado: vale só enquanto a página estiver aberta. */
  }

  listeners.forEach((listener) => listener());
}

/* Avisa quando a sessão muda, nesta aba ou em outra. */
export function subscribeSession(listener: () => void) {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}
