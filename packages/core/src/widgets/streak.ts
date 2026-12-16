import { getStreakSummary } from "../streak/server";
import type { WidgetDataProps } from "./types";

/* "Sequência": a sequência de leitura de agora. */
export async function loadStreakData({ owner }: WidgetDataProps) {
  return { summary: await getStreakSummary(owner.id, owner.timeZone) };
}
