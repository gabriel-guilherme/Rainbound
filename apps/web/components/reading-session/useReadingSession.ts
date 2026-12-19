"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import {
  dismissFinishedSession,
  extendSession,
  finishTimer,
  isSessionActive,
  parseSessionState,
  pauseSession,
  resetSession,
  setSessionDuration,
  setSessionMode,
  startSession,
  type SessionMode,
  type SessionState,
} from "@rainbound/core/streak/session";

import { readSessionRaw, readSessionState, subscribeSession, writeSessionState } from "./sessionState";
import { useNow } from "@/lib/useNow";

/*
 * Sessão de leitura no React: o estado salvo (sessionState.ts), a hora do
 * último tique (useNow) e as ações dos botões. Leitor e widget usam este
 * hook e veem a mesma sessão.
 */
export function useReadingSession() {
  /* Antes da hidratação usa o padrão (parado), como o servidor. */
  const raw = useSyncExternalStore(subscribeSession, readSessionRaw, () => null);
  const state = useMemo(() => parseSessionState(raw), [raw]);
  const now = useNow();
  const isActive = isSessionActive(state);

  /*
   * Fim do timer: agendado para o milissegundo em que acaba (não espera o
   * próximo tique). Para e marca o aviso. Todos os componentes que usam a
   * sessão agendam isto; a conferência no estado salvo evita gravar duas
   * vezes. Se a aba estava fechada e o fim já passou, roda na hora.
   */
  const { running, mode, endsAt } = state;

  useEffect(() => {
    if (!running || mode !== "timer" || !endsAt) {
      return;
    }

    const finish = () => {
      const current = readSessionState();
      const next = finishTimer(current, endsAt);

      if (next !== current) writeSessionState(next);
    };

    const timeout = setTimeout(finish, Math.max(0, endsAt - Date.now()));

    return () => clearTimeout(timeout);
  }, [running, mode, endsAt]);

  /* Toda ação parte do estado salvo agora (pode ter mudado em outra aba). */
  const update = useCallback((change: (current: SessionState) => SessionState) => {
    writeSessionState(change(readSessionState()));
  }, []);

  /* As ações ficam no core (core/streak/session.ts), com a hora do clique. */
  const setMode = useCallback((mode: SessionMode) => update((current) => setSessionMode(current, mode)), [update]);

  /* Escolhe a duração do timer (só parado); zera o que faltava. */
  const setDuration = useCallback(
    (minutes: number) => update((current) => setSessionDuration(current, minutes)),
    [update],
  );

  const start = useCallback(() => update((current) => startSession(current, Date.now())), [update]);

  const pause = useCallback(() => update((current) => pauseSession(current, Date.now())), [update]);

  /* Zera a sessão e mantém o modo e a duração escolhidos. */
  const reset = useCallback(() => update(resetSession), [update]);

  /* "Mais 5 min" no aviso de fim. */
  const extend = useCallback(
    (minutes: number) => update((current) => extendSession(current, minutes, Date.now())),
    [update],
  );

  /* Fecha o aviso de fim e deixa o timer pronto para outra rodada. */
  const dismissFinished = useCallback(() => update(dismissFinishedSession), [update]);

  return {
    state,
    now,
    isActive,
    setMode,
    setDuration,
    start,
    pause,
    reset,
    extend,
    dismissFinished,
  };
}
