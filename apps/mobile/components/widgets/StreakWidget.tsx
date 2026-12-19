import { useState } from "react";

import StreakOverview from "@/components/reading-streak/StreakOverview";
import StreakSheet, { type SheetView } from "@/components/reading-streak/StreakSheet";

import WidgetCard from "./WidgetCard";

/*
 * "Sequência": o mesmo cartão da gaveta da gota (dias seguidos, recorde,
 * hoje, a semana e o cronômetro), com o resumo do aparelho (soma o tempo
 * ainda não enviado). "Cronometrar" e "Meta" abrem a gaveta da sequência
 * direto no lugar certo. Igual nas duas versões.
 */
export default function StreakWidget() {
  const [sheet, setSheet] = useState<SheetView | null>(null);

  return (
    <WidgetCard label="Sequência">
      <StreakOverview onOpenSession={() => setSheet("session")} onEditGoal={() => setSheet("goal")} />
      <StreakSheet visible={sheet !== null} startOn={sheet ?? "overview"} onClose={() => setSheet(null)} />
    </WidgetCard>
  );
}
