import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import type { SpineBook } from "@rainbound/core/books/spine";
import type { Avatar } from "@rainbound/core/profile/avatar";
import type { StreakSummary } from "@rainbound/core/streak/rules";

import { apiFetch } from "../api";
import { setSummary } from "../streak/store";
import { useHomeSections } from "./sections";

export type ContinueBook = {
  id: string;
  title: string;
  coverUrl: string | null;
  filePath: string | null;
  progress: { percentage: number; currentPosition: number; totalPositions: number | null; locator: string | null } | null;
};

/* Um trecho de anotação para "Pequenos pensamentos". */
export type Thought = { title: string; note: string };

/* O que o app usa de GET /v1/me/home (core/views/home.ts). */
export type HomeData = {
  continueReading: ContinueBook | null;
  streak: StreakSummary;
  /* Conteúdo das seções escolhidas (vazio para as que não estão no Início). */
  thoughts: Thought[];
  recent: SpineBook[];
  /* Só o que o Início usa das preferências da conta. */
  preferences: { seenWidgetNews?: string | null };
};

export const HOME_KEY = ["home"] as const;

/*
 * O Início: "Continuar", a sequência (o resumo também vai para o contador
 * do aparelho) e o conteúdo das seções guardadas no aparelho (a API só
 * busca o que elas mostram, como no site).
 */
export function useHome() {
  /* Em ordem fixa: mudar só a ordem das seções não busca de novo. */
  const sections = [...useHomeSections()].sort().join(",");
  const query = useQuery({
    queryKey: [...HOME_KEY, sections],
    queryFn: () => apiFetch<HomeData>("/v1/me/home", { query: { sections } }),
    placeholderData: (previous) => previous,
  });

  useEffect(() => {
    if (query.data) setSummary(query.data.streak);
  }, [query.data]);

  return query;
}

/* Nome e avatar de quem está logado (GET /v1/me/account, o mesmo do menu da conta no site). */
export function useAccount() {
  return useQuery({
    queryKey: ["me", "account"],
    queryFn: () => apiFetch<{ name: string; avatar: Avatar }>("/v1/me/account"),
    staleTime: 5 * 60_000,
  });
}

/* Muda a meta diária (PUT /v1/streak/goal) e guarda o resumo novo. */
export function useSaveGoal() {
  const queryClient = useQueryClient();

  return async (minutes: number) => {
    const { summary } = await apiFetch<{ summary: StreakSummary }>("/v1/streak/goal", { method: "PUT", json: { minutes } });

    setSummary(summary);
    void queryClient.invalidateQueries({ queryKey: HOME_KEY });
  };
}
