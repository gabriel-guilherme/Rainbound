/*
 * Contagem do tempo de leitura no localStorage, compartilhada entre abas. As
 * regras ficam em core/streak/readingTime.ts; o envio, em readingTimeSync.ts.
 */

import { readSessionState } from "@/components/reading-session/sessionState";
import {
  countReadingTime as countIn,
  parseReadingTime,
  type ReadingTimeData,
} from "@rainbound/core/streak/readingTime";

export type { ReadingTimeData };

const STORAGE_KEY = "rainbound:reading-time";

/// Leitura e gravação

let memoryValue: string | null = null;
const listeners = new Set<() => void>();

/* Texto salvo, como está no localStorage (ou na memória, se bloqueado). */
export function readReadingTimeRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return memoryValue;
  }
}

export function readReadingTime(): ReadingTimeData {
  return parseReadingTime(readReadingTimeRaw());
}

export function writeReadingTime(data: ReadingTimeData) {
  const value = JSON.stringify(data);
  memoryValue = value;

  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* Storage bloqueado: vale só enquanto a página estiver aberta. */
  }

  listeners.forEach((listener) => listener());
}

/* Avisa quando a contagem muda, nesta aba ou em outra. */
export function subscribeReadingTime(listener: () => void) {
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

/// Contagem

/*
 * Conta o tempo desde a última contagem até `now`. `readerFrom`: desde
 * quando o leitor desta aba está em uso (null quando não está).
 */
export function countReadingTime(now: number, readerFrom: number | null) {
  const next = countIn(readReadingTime(), readSessionState(), now, readerFrom);

  if (next) writeReadingTime(next);
}
