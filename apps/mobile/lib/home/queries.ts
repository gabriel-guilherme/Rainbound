import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { type HomeData, HomeDataSchema } from "@rainbound/core/pages/contracts";
import type { Avatar } from "@rainbound/core/profile/avatar";
import type { StreakSummary } from "@rainbound/core/streak/rules";

import { apiFetch } from "../api";
import { setSummary } from "../streak/store";
import { useHomeSections } from "./sections";

export type { HomeData };
export type ContinueBook = NonNullable<HomeData["continueReading"]>;
/* Um trecho de anotação para "Pequenos pensamentos". */
export type Thought = HomeData["thoughts"][number];

export const HOME_KEY = ["home"] as const;

/*
 * O Início: Continuar, a sequência (o resumo vai também para o contador do
 * aparelho) e o conteúdo das seções escolhidas.
 */
export function useHome() {
  /* Em ordem fixa: mudar só a ordem das seções não busca de novo. */
  const sections = [...useHomeSections()].sort().join(",");
  const query = useQuery({
    queryKey: [...HOME_KEY, sections],
    queryFn: () => apiFetch("/v1/me/home", { query: { sections }, schema: HomeDataSchema }),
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
