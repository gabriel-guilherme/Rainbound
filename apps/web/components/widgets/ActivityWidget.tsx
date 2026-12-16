import ActivityCard from "@/components/reading-streak/ActivityCard";

import type { loadActivityData } from "@rainbound/core/widgets/activity";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Atividade do ano": mapa dos dias lidos, a partir dos mesmos registros
 * da sequência (ReadingDay). Para o próprio dono, o navegador soma o tempo
 * de hoje ainda não enviado (components/reading-streak).
 */
export default async function ActivityWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { summary, days } = await loadWidgetData<typeof loadActivityData>("activity", { variant, look, owner, isOwner });

  return <ActivityCard variant={variant} initial={summary} days={days} isOwner={isOwner} />;
}
