import StreakCard from "@/components/reading-streak/StreakCard";

import type { loadStreakData } from "@rainbound/core/widgets/streak";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Sequência": dias seguidos lendo a meta diária. O servidor monta o
 * resumo no fuso do dono; para o próprio dono, o navegador soma o tempo
 * contado e ainda não enviado (components/reading-streak).
 */
export default async function StreakWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { summary } = await loadWidgetData<typeof loadStreakData>("streak", { variant, look, owner, isOwner });

  return <StreakCard variant={variant} initial={summary} isOwner={isOwner} />;
}
