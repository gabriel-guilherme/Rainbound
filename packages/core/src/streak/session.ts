/*
 * Sessão de leitura (cronômetro ou timer): o formato salvo, os cálculos de
 * tempo e as ações dos botões, em funções puras (recebem o estado e a hora;
 * quem chama guarda o resultado). O site guarda no localStorage
 * (apps/web/components/reading-session/sessionState.ts) e o app, no aparelho.
 *
 * Guarda horários, não contagens: rodando, o cronômetro guarda quando
 * começou e o timer guarda quando acaba. Assim o tempo segue certo mesmo
 * com a aba (ou o app) fechada ou em segundo plano.
 */

export type SessionMode = "stopwatch" | "timer";

export type SessionState = {
  mode: SessionMode;
  running: boolean;
  /* Cronômetro: tempo acumulado das partes pausadas. */
  elapsedMs: number;
  /* Cronômetro rodando: quando a parte atual começou. */
  startedAt: number | null;
  /* Primeiro início da sessão ("lendo desde 21:08"). */
  firstStartedAt: number | null;
  /* Timer: duração escolhida (fica para a próxima rodada). */
  durationMs: number;
  /*
   * Timer: tamanho da rodada atual. Igual à duração, exceto depois de
   * "Mais 5 min" (rodada de 5 min sem mudar a duração escolhida).
   */
  runMs: number;
  /* Timer: quanto falta (parado ou pausado). */
  remainingMs: number;
  /* Timer rodando: quando acaba. */
  endsAt: number | null;
  /* Timer acabou e o aviso ainda não foi fechado. */
  finishedAt: number | null;
};

export const TIMER_PRESETS_MIN = [15, 25, 45, 60] as const;
export const MIN_TIMER_MIN = 1;
export const MAX_TIMER_MIN = 180;

const DEFAULT_DURATION_MS = 25 * 60_000;

export const DEFAULT_SESSION_STATE: SessionState = {
  mode: "timer",
  running: false,
  elapsedMs: 0,
  startedAt: null,
  firstStartedAt: null,
  durationMs: DEFAULT_DURATION_MS,
  runMs: DEFAULT_DURATION_MS,
  remainingMs: DEFAULT_DURATION_MS,
  endsAt: null,
  finishedAt: null,
};

export function clampDuration(ms: number) {
  return Math.min(Math.max(ms, MIN_TIMER_MIN * 60_000), MAX_TIMER_MIN * 60_000);
}

function isTime(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function timeOrNull(value: unknown) {
  return isTime(value) ? value : null;
}

/* Lê o salvo; qualquer coisa fora do formato volta ao padrão. */
export function parseSessionState(raw: string | null): SessionState {
  if (!raw) {
    return DEFAULT_SESSION_STATE;
  }

  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const durationMs = isTime(data.durationMs)
      ? clampDuration(data.durationMs)
      : DEFAULT_DURATION_MS;
    const runMs = isTime(data.runMs) && data.runMs > 0 ? data.runMs : durationMs;

    const state: SessionState = {
      mode: data.mode === "stopwatch" ? "stopwatch" : "timer",
      running: data.running === true,
      elapsedMs: isTime(data.elapsedMs) ? data.elapsedMs : 0,
      startedAt: timeOrNull(data.startedAt),
      firstStartedAt: timeOrNull(data.firstStartedAt),
      durationMs,
      runMs,
      remainingMs: isTime(data.remainingMs)
        ? Math.min(data.remainingMs, runMs)
        : runMs,
      endsAt: timeOrNull(data.endsAt),
      finishedAt: timeOrNull(data.finishedAt),
    };

    /* Rodando sem o horário de referência não tem como contar. */
    if (state.running && (state.mode === "stopwatch" ? !state.startedAt : !state.endsAt)) {
      return { ...state, running: false };
    }

    return state;
  } catch {
    return DEFAULT_SESSION_STATE;
  }
}

/// Tempos

/* Há algo em andamento (rodando ou pausado) que precisa de "Zerar". */
export function isSessionActive(state: SessionState) {
  if (state.running) return true;

  return state.mode === "stopwatch"
    ? state.elapsedMs > 0
    : state.remainingMs < state.runMs;
}

/*
 * A hora do tique pode ser até 1 s mais antiga que o clique em Começar:
 * os limites abaixo impedem o cronômetro de ficar negativo e o timer de
 * mostrar mais que o tempo da rodada nesse instante.
 */
export function getElapsedMs(state: SessionState, now: number) {
  const running =
    state.running && state.startedAt ? Math.max(0, now - state.startedAt) : 0;

  return state.elapsedMs + running;
}

export function getRemainingMs(state: SessionState, now: number) {
  return state.running && state.endsAt
    ? Math.min(state.remainingMs, Math.max(0, state.endsAt - now))
    : state.remainingMs;
}

/* "18:42" ou "1:05:30" (acima de uma hora). */
export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, "0");

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

/// Ações (cada uma devolve o estado novo; parado onde não faz sentido, devolve o mesmo)

export function setSessionMode(current: SessionState, mode: SessionMode): SessionState {
  return current.running ? current : { ...current, mode };
}

/* Escolhe a duração do timer (só parado); zera o que faltava. */
export function setSessionDuration(current: SessionState, minutes: number): SessionState {
  if (current.running || !Number.isFinite(minutes)) return current;

  const durationMs = clampDuration(Math.round(minutes) * 60_000);

  return {
    ...current,
    durationMs,
    runMs: durationMs,
    remainingMs: durationMs,
    finishedAt: null,
  };
}

export function startSession(current: SessionState, now: number): SessionState {
  if (current.running) return current;

  const firstStartedAt = current.firstStartedAt ?? now;

  if (current.mode === "stopwatch") {
    return { ...current, running: true, startedAt: now, firstStartedAt };
  }

  /* Timer que já tinha acabado recomeça do início. */
  const restart = current.remainingMs <= 0;
  const remaining = restart ? current.durationMs : current.remainingMs;

  return {
    ...current,
    running: true,
    runMs: restart ? current.durationMs : current.runMs,
    remainingMs: remaining,
    endsAt: now + remaining,
    firstStartedAt,
    finishedAt: null,
  };
}

export function pauseSession(current: SessionState, now: number): SessionState {
  if (!current.running) return current;

  if (current.mode === "stopwatch") {
    return {
      ...current,
      running: false,
      elapsedMs: getElapsedMs(current, now),
      startedAt: null,
    };
  }

  return {
    ...current,
    running: false,
    remainingMs: getRemainingMs(current, now),
    endsAt: null,
  };
}

/* Zera a sessão e mantém o modo e a duração escolhidos. */
export function resetSession(current: SessionState): SessionState {
  return {
    ...DEFAULT_SESSION_STATE,
    mode: current.mode,
    durationMs: current.durationMs,
    runMs: current.durationMs,
    remainingMs: current.durationMs,
  };
}

/* "Mais 5 min" no aviso de fim. */
export function extendSession(current: SessionState, minutes: number, now: number): SessionState {
  const extra = minutes * 60_000;

  return {
    ...current,
    mode: "timer",
    running: true,
    runMs: extra,
    remainingMs: extra,
    endsAt: now + extra,
    finishedAt: null,
  };
}

/* O timer chegou ao fim: para e marca o aviso (só se é a mesma rodada que terminou em `endsAt`). */
export function finishTimer(current: SessionState, endsAt: number): SessionState {
  if (current.running && current.mode === "timer" && current.endsAt === endsAt) {
    return { ...current, running: false, remainingMs: 0, endsAt: null, finishedAt: endsAt };
  }

  return current;
}

/* Fecha o aviso de fim e deixa o timer pronto para outra rodada. */
export function dismissFinishedSession(current: SessionState): SessionState {
  return {
    ...current,
    running: false,
    runMs: current.durationMs,
    remainingMs: current.durationMs,
    endsAt: null,
    firstStartedAt: null,
    finishedAt: null,
  };
}
