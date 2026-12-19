import { ChevronLeft } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import BottomSheet from "@/components/common/BottomSheet";
import { useStreakSummary } from "@/lib/streak/useStreak";
import palette from "@/theme/palette";

import GoalPanel from "./GoalPanel";
import SessionPanel from "./SessionPanel";
import StreakOverview from "./StreakOverview";

export type SheetView = "overview" | "session" | "goal";

/*
 * A gaveta da gota do topo: a sequência (dias, recorde, hoje, semana) e,
 * na mesma gaveta, o cronômetro e a meta diária, com "Sequência" para
 * voltar. Uma gaveta só, sem abrir outra por cima.
 */
export default function StreakSheet({
  visible,
  onClose,
  bookTitle,
  startOn = "overview",
}: {
  visible: boolean;
  onClose: () => void;
  bookTitle?: string;
  /* Onde a gaveta abre (o widget Sequência abre direto no cronômetro ou na meta). */
  startOn?: SheetView;
}) {
  const summary = useStreakSummary();
  const [view, setView] = useState<SheetView>(startOn);
  const [wasVisible, setWasVisible] = useState(visible);

  /* Cada vez que abre, começa em `startOn`. */
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setView(startOn);
  }

  const close = () => {
    onClose();
    setView("overview");
  };

  return (
    <BottomSheet visible={visible} onClose={close} label="Sequência de leitura">
      <View className="gap-3 px-4 pb-2">
        {view !== "overview" && (
          <Pressable accessibilityRole="button" onPress={() => setView("overview")} className="min-h-9 flex-row items-center gap-1 self-start">
            <ChevronLeft size={16} color={`${palette.contrast}bf`} />
            <Text className="font-sans text-sm text-contrast/75">Sequência</Text>
          </Pressable>
        )}

        {view === "overview" && <StreakOverview onOpenSession={() => setView("session")} onEditGoal={() => setView("goal")} />}
        {view === "session" && <SessionPanel bookTitle={bookTitle} />}
        {view === "goal" && summary && <GoalPanel goalMinutes={summary.goalMinutes} onDone={() => setView("overview")} />}
      </View>
    </BottomSheet>
  );
}
