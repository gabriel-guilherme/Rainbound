import WeekCard from "@/components/reading-streak/WeekCard";

import type { loadWeekData } from "@rainbound/core/widgets/week";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Minutos da semana": minutos lidos por dia, dos mesmos registros da
 * sequência (ReadingDay). Busca as semanas que as setas alcançam e mais
 * uma, para comparar a mais antiga com a anterior.
 */
export default async function WeekWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { summary, days } = await loadWidgetData<typeof loadWeekData>("week", { variant, look, owner, isOwner });

  return <WeekCard variant={variant} initial={summary} days={days} isOwner={isOwner} />;
}
