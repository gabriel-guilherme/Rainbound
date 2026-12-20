import { useState } from "react";

import StreakOverview from "@/components/reading-streak/StreakOverview";
import StreakSheet, { type SheetView } from "@/components/reading-streak/StreakSheet";

import WidgetCard from "./WidgetCard";

/*
 * "Sequência": o cartão da gaveta da gota. "Cronometrar" e "Meta" abrem a
 * gaveta direto no lugar certo.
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
