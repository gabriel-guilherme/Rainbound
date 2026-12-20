import { addDays, MAX_WEEKS_BACK, weekStartOf } from "../../../streak/rules";
import { getReadingDays, getStreakSummary, todayIn } from "../../../streak/server/streak";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Semana": a sequência e os dias lidos das últimas semanas. */
export async function loadWeekData({ owner }: WidgetDataProps) {
  const from = addDays(weekStartOf(todayIn(owner.timeZone)), -7 * (MAX_WEEKS_BACK + 1));

  const [summary, days] = await Promise.all([
    getStreakSummary(owner.id, owner.timeZone),
    getReadingDays(owner.id, from),
  ]);

  return { summary, days };
}
