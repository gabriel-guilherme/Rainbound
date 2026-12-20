import { getStreakSummary } from "../../../streak/server/streak";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Sequência": a sequência de leitura de agora. */
export async function loadStreakData({ owner }: WidgetDataProps) {
  return { summary: await getStreakSummary(owner.id, owner.timeZone) };
}
