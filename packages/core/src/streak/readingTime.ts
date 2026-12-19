import { addDays, localDateKey, nextLocalMidnight } from "./rules";
import type { SessionState } from "./session";

/*
 * Contagem do tempo de leitura para a sequência, em funções puras (o site
 * guarda no localStorage; o app, no aparelho). `countedUntil` marca até onde já
 * contou, para duas abas (ou o app e o leitor) não contarem em dobro; `pending`
 * guarda os milissegundos não enviados, por dia. Conta o leitor em uso e a
 * Sessão rodando, sem somar o mesmo trecho duas vezes.
 */

export type ReadingTimeData = {
  countedUntil: number | null;
  pending: Record<string, number>;
};

export const EMPTY_READING_TIME: ReadingTimeData = { countedUntil: null, pending: {} };

/* Cronômetro esquecido ligado: conta no máximo as últimas 4 horas. */
const MAX_STOPWATCH_MS = 4 * 60 * 60 * 1000;

export function parseReadingTime(raw: string | null): ReadingTimeData {
  if (!raw) return EMPTY_READING_TIME;

  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const pending: Record<string, number> = {};

    if (typeof data.pending === "object" && data.pending !== null) {
      for (const [date, ms] of Object.entries(data.pending)) {
        if (typeof ms === "number" && Number.isFinite(ms) && ms > 0) {
          pending[date] = ms;
        }
      }
    }

    const countedUntil =
      typeof data.countedUntil === "number" && Number.isFinite(data.countedUntil)
        ? data.countedUntil
        : null;

    return { countedUntil, pending };
  } catch {
    return EMPTY_READING_TIME;
  }
}

/* Trecho em que a sessão rodou até `now` (ou null, parada). */
function sessionRange(session: SessionState, now: number): [number, number] | null {
  if (!session.running) return null;

  if (session.mode === "stopwatch" && session.startedAt) {
    return [Math.max(session.startedAt, now - MAX_STOPWATCH_MS), now];
  }

  if (session.mode === "timer" && session.endsAt) {
    return [session.endsAt - session.remainingMs, Math.min(session.endsAt, now)];
  }

  return null;
}

/* Soma o trecho aos dias, partindo na meia-noite do aparelho. */
function addRange(pending: Record<string, number>, start: number, end: number) {
  let from = start;

  while (from < end) {
    const to = Math.min(end, nextLocalMidnight(from));
    const day = localDateKey(from);

    pending[day] = (pending[day] ?? 0) + (to - from);
    from = to;
  }
}

/* Junta trechos que se sobrepõem (leitor + sessão ao mesmo tempo). */
function mergeRanges(ranges: [number, number][]) {
  const sorted = ranges.filter(([start, end]) => end > start).sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];

  for (const range of sorted) {
    const last = merged.at(-1);

    if (last && range[0] <= last[1]) {
      last[1] = Math.max(last[1], range[1]);
    } else {
      merged.push([...range]);
    }
  }

  return merged;
}

/*
 * Conta o tempo desde a última contagem até `now` (`readerFrom`: desde quando o
 * leitor está em uso). Null quando não há o que gravar.
 */
export function countReadingTime(
  data: ReadingTimeData,
  session: SessionState,
  now: number,
  readerFrom: number | null,
): ReadingTimeData | null {
  const from = data.countedUntil ?? now;

  if (now <= from) {
    return data.countedUntil === null ? { ...data, countedUntil: now } : null;
  }

  const ranges: [number, number][] = [];
  const range = sessionRange(session, now);

  if (range) ranges.push([Math.max(range[0], from), range[1]]);
  if (readerFrom !== null) ranges.push([Math.max(readerFrom, from), now]);

  const pending = { ...data.pending };

  for (const [start, end] of mergeRanges(ranges)) {
    addRange(pending, start, end);
  }

  /* O servidor só aceita hoje e ontem: o resto não tem para onde ir. */
  const yesterday = addDays(localDateKey(now), -1);

  for (const date of Object.keys(pending)) {
    if (date < yesterday) delete pending[date];
  }

  return { countedUntil: now, pending };
}

export type ReadingTimeEntry = { date: string; seconds: number };

/* Os segundos inteiros de cada dia vão no envio; a fração fica para o próximo. */
export function splitPendingForSending(pending: Record<string, number>) {
  const entries: ReadingTimeEntry[] = [];
  const remainder: Record<string, number> = {};

  for (const [date, ms] of Object.entries(pending)) {
    const seconds = Math.floor(ms / 1000);

    if (seconds > 0) entries.push({ date, seconds });
    if (ms - seconds * 1000 > 0) remainder[date] = ms - seconds * 1000;
  }

  return { entries, remainder };
}
