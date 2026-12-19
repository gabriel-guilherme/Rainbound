import { useEffect, useState, useSyncExternalStore } from "react";

import { goalSeconds, localDateKey } from "@rainbound/core/streak/rules";

import { getJustMet, getSummary, getUnsyncedMs, readingTimeStore, sessionStore, subscribeSummary } from "./store";

/* A sessão de leitura salva no aparelho (muda nas ações e no fim do timer). */
export function useSession() {
  return useSyncExternalStore(sessionStore.subscribe, sessionStore.get);
}

/* A hora atual, batendo a cada segundo enquanto `active` (o relógio da sessão). */
export function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;

    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(interval);
  }, [active]);

  return now;
}

/* Hoje deu "Dia garantido!" agora (o aviso no topo). */
export function useJustMet() {
  return useSyncExternalStore(subscribeSummary, getJustMet);
}

/*
 * O resumo com o tempo de hoje somado ao que ainda não foi enviado, para a
 * contagem andar antes da resposta.
 */
export function useStreakSummary() {
  const summary = useSyncExternalStore(subscribeSummary, getSummary);
  const today = useToday();

  useSyncExternalStore(readingTimeStore.subscribe, readingTimeStore.get);

  if (!summary) return null;

  const todaySeconds = summary.today === today ? summary.todaySeconds + getUnsyncedMs(today) / 1000 : summary.todaySeconds;
  const goal = goalSeconds(summary.goalMinutes);

  return { ...summary, todaySeconds, goal, metToday: summary.metToday || todaySeconds >= goal };
}

/* A data de hoje no aparelho, conferida a cada minuto (vira à meia-noite sem esperar outra renderização). */
function useToday() {
  const [today, setToday] = useState(() => localDateKey(Date.now()));

  useEffect(() => {
    const interval = setInterval(() => setToday(localDateKey(Date.now())), 60_000);

    return () => clearInterval(interval);
  }, []);

  return today;
}
