import { AppState } from "react-native";

import {
  countReadingTime,
  parseReadingTime,
  splitPendingForSending,
  type ReadingTimeData,
} from "@rainbound/core/streak/readingTime";
import { goalSeconds, localDateKey, type StreakSummary } from "@rainbound/core/streak/rules";
import {
  dismissFinishedSession,
  extendSession,
  finishTimer,
  parseSessionState,
  pauseSession,
  resetSession,
  setSessionDuration,
  setSessionMode,
  startSession,
  type SessionMode,
  type SessionState,
} from "@rainbound/core/streak/session";

import { apiFetch } from "../api";
import { persistedValue } from "../storage";

/*
 * Sequência no app: a sessão de leitura e o tempo lido, guardados no aparelho,
 * com as regras do core. O tempo vai à API de tempos em tempos, ao parar a
 * sessão e ao ir para o segundo plano. Os hooks ficam em useStreak.ts.
 */

export const sessionStore = persistedValue<SessionState>("rainbound:reading-session", parseSessionState);
export const readingTimeStore = persistedValue<ReadingTimeData>("rainbound:reading-time", parseReadingTime);

/// Resumo da sequência (vem do Início e de cada envio)

let summary: StreakSummary | null = null;
const summaryListeners = new Set<() => void>();

/* Dia em que o "Dia garantido!" já apareceu (só uma vez por dia). */
let celebratedDay: string | null = null;
let justMet = false;

export function getSummary() {
  return summary;
}

export function getJustMet() {
  return justMet;
}

export function subscribeSummary(listener: () => void) {
  summaryListeners.add(listener);

  return () => {
    summaryListeners.delete(listener);
  };
}

function emitSummary() {
  summaryListeners.forEach((listener) => listener());
}

/* Guarda o resumo mais novo (o servidor manda `generatedAt`). */
export function setSummary(next: StreakSummary) {
  if (summary && next.generatedAt < summary.generatedAt) return;

  summary = next;
  checkGoal();
  emitSummary();
}

export function dismissJustMet() {
  justMet = false;
  emitSummary();
}

/* Milissegundos de hoje ainda não enviados (somam na tela até o servidor confirmar). */
export function getUnsyncedMs(date: string) {
  return readingTimeStore.get().pending[date] ?? 0;
}

/* Bateu a meta agora (contando o que ainda não foi enviado)? Mostra o aviso uma vez por dia. */
function checkGoal() {
  if (!summary) return;

  const today = localDateKey(Date.now());

  if (summary.today !== today || celebratedDay === today) return;

  /* Já garantido ao abrir (ou em outro aparelho): não comemora. */
  if (summary.metToday) {
    celebratedDay = today;
    return;
  }

  if (summary.todaySeconds + getUnsyncedMs(today) / 1000 >= goalSeconds(summary.goalMinutes)) {
    celebratedDay = today;
    justMet = true;
  }
}

/// Contagem e envio

function timeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

/// Leitor em uso

/* Sem mexer no leitor por mais que isso, ele para de contar (como no site). */
const READER_IDLE_MS = 5 * 60 * 1000;

let readerOpen = false;
/* Desde quando o trecho atual do leitor conta (volta a zerar depois de parado ou em segundo plano). */
let readerSince = 0;
let lastReaderActivity = 0;
/* Atualizado pelo motor: na troca para o segundo plano ainda conta até o instante da troca. */
let appActive = AppState.currentState === "active";

function readerFrom(now: number) {
  if (!readerOpen || !appActive || now - lastReaderActivity > READER_IDLE_MS) return null;

  return readerSince;
}

/* O leitor abriu: o tempo nele conta para a sequência, junto com a sessão. */
export function openReader() {
  countNow();
  readerOpen = true;
  readerSince = Date.now();
  lastReaderActivity = readerSince;
}

/* Toque, página virada ou rolagem no leitor. Depois de parado, volta a contar daqui. */
export function markReaderActivity() {
  const now = Date.now();

  if (readerOpen && now - lastReaderActivity > READER_IDLE_MS) {
    countNow();
    readerSince = now;
  }

  lastReaderActivity = now;
}

export function closeReader() {
  countNow();
  readerOpen = false;
  void flushReadingTime();
}

/* Soma o tempo da sessão e do leitor desde a última contagem. */
export function countNow() {
  const now = Date.now();
  const next = countReadingTime(readingTimeStore.get(), sessionStore.get(), now, readerFrom(now));

  if (next) {
    readingTimeStore.set(next);
    checkGoal();
    emitSummary();
  }
}

let flushing = false;

/* Envia os segundos inteiros pendentes; sem conexão, eles voltam para o próximo envio. */
export async function flushReadingTime() {
  const zone = timeZone();

  if (!zone || flushing) return;

  countNow();

  const data = readingTimeStore.get();
  const { entries, remainder } = splitPendingForSending(data.pending);

  if (entries.length === 0) return;

  flushing = true;
  readingTimeStore.set({ ...data, pending: remainder });

  try {
    setSummary(await apiFetch<StreakSummary>("/v1/streak/reading-time", { method: "POST", json: { timeZone: zone, entries } }));
  } catch {
    const current = readingTimeStore.get();
    const pending = { ...current.pending };

    for (const { date, seconds } of entries) pending[date] = (pending[date] ?? 0) + seconds * 1000;

    readingTimeStore.set({ ...current, pending });
  } finally {
    flushing = false;
  }
}

/// Ações da sessão

function updateSession(change: (current: SessionState) => SessionState) {
  countNow();
  sessionStore.set(change(sessionStore.get()));
  scheduleTimerEnd();
}

export const sessionActions = {
  setMode: (mode: SessionMode) => updateSession((current) => setSessionMode(current, mode)),
  setDuration: (minutes: number) => updateSession((current) => setSessionDuration(current, minutes)),
  start: () => updateSession((current) => startSession(current, Date.now())),
  pause: () => {
    updateSession((current) => pauseSession(current, Date.now()));
    void flushReadingTime();
  },
  reset: () => {
    updateSession(resetSession);
    void flushReadingTime();
  },
  extend: (minutes: number) => updateSession((current) => extendSession(current, minutes, Date.now())),
  dismissFinished: () => updateSession(dismissFinishedSession),
};

/* Fim do timer: agendado para o instante em que acaba (se o app estava fechado e já passou, na hora). */
let timerEnd: ReturnType<typeof setTimeout> | undefined;

function scheduleTimerEnd() {
  clearTimeout(timerEnd);

  const { running, mode, endsAt } = sessionStore.get();

  if (!running || mode !== "timer" || !endsAt) return;

  timerEnd = setTimeout(() => {
    countNow();
    sessionStore.set(finishTimer(sessionStore.get(), endsAt));
    void flushReadingTime();
  }, Math.max(0, endsAt - Date.now()));
}

/// Motor (ligado uma vez, com o login)

const TICK_MS = 15_000;
const FLUSH_MS = 60_000;

let started = false;

/*
 * Liga a contagem: carrega o salvo, conta a cada 15 s com a sessão rodando,
 * envia a cada minuto e ao ir para o segundo plano, e retoma ao voltar.
 */
export async function startStreakEngine() {
  if (started) return;

  started = true;
  await Promise.all([sessionStore.load(), readingTimeStore.load()]);
  scheduleTimerEnd();
  countNow();
  void flushReadingTime();

  setInterval(() => {
    if (sessionStore.get().running || readerOpen) countNow();
  }, TICK_MS);
  setInterval(() => void flushReadingTime(), FLUSH_MS);

  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      /* O tempo em segundo plano não conta para o leitor. */
      appActive = true;
      readerSince = Date.now();
      lastReaderActivity = readerSince;
      scheduleTimerEnd();
      countNow();
    } else {
      countNow();
      appActive = false;
      void flushReadingTime();
    }
  });
}

/* Ao sair da conta: a sessão e o tempo deste aparelho não passam para a próxima conta. */
export async function clearStreakDevice() {
  clearTimeout(timerEnd);
  summary = null;
  celebratedDay = null;
  justMet = false;
  await Promise.all([sessionStore.clear(), readingTimeStore.clear()]);
}
