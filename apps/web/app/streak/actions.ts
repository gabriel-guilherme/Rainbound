"use server";

import type { StreakSummary } from "@rainbound/core/streak/rules";

import { apiActionResult } from "@/lib/api/server";

/*
 * Meta diária da sequência (painel do leitor e widget da home): repassa à
 * API (/v1/streak/goal). Devolve `{ error }` em vez de lançar.
 */
export async function updateDailyGoal(minutes: number): Promise<{ summary?: StreakSummary; error?: string }> {
  return apiActionResult<{ summary: StreakSummary }>("/v1/streak/goal", { method: "PUT", json: { minutes } });
}
