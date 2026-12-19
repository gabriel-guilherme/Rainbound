import { goalSeconds, type StreakSummary } from "@rainbound/core/streak/rules";

import { useStreakSummary } from "../streak/useStreak";

export type ReadingDay = { date: string; seconds: number; met: boolean };

/*
 * Os dias lidos de um widget (Semana, Atividade) com hoje somando o tempo ainda
 * não enviado do aparelho.
 */
export function useReadingDays(fallback: StreakSummary | undefined, days: ReadingDay[] | undefined) {
  const live = useStreakSummary();
  const summary = live ?? fallback;

  if (!summary || !days) return null;

  const goal = goalSeconds(summary.goalMinutes);
  const byDate = new Map(days.map((day) => [day.date, day]));
  const stored = byDate.get(summary.today);
  const todaySeconds = Math.max(stored?.seconds ?? 0, live?.todaySeconds ?? summary.todaySeconds);

  byDate.set(summary.today, {
    date: summary.today,
    seconds: todaySeconds,
    met: Boolean(stored?.met) || summary.metToday || todaySeconds >= goal,
  });

  return { summary, goal, byDate };
}
