import { getReadingDays, getStreakSummary } from "../streak/server";
import type { WidgetDataProps } from "./types";

/* "Atividade": a sequência e o mapa de dias lidos. */
export async function loadActivityData({ owner }: WidgetDataProps) {
  const [summary, days] = await Promise.all([getStreakSummary(owner.id, owner.timeZone), getReadingDays(owner.id)]);

  return { summary, days };
}
