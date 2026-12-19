import { Pencil, Timer } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { formatDuration, getElapsedMs, getRemainingMs } from "@rainbound/core/streak/session";

import { useNow, useSession, useStreakSummary } from "@/lib/streak/useStreak";
import palette from "@/theme/palette";

import DropIcon from "./DropIcon";
import StreakWeek from "./StreakWeek";

/*
 * A sequência na gaveta da gota (como o cartão do site): dias seguidos e
 * recorde, a barra de hoje, a semana e o "Cronometrar leitura" (rodando,
 * mostra o relógio). "Meta" abre a escolha da meta diária.
 */
export default function StreakOverview({ onOpenSession, onEditGoal }: { onOpenSession: () => void; onEditGoal: () => void }) {
  const summary = useStreakSummary();
  const session = useSession();
  const now = useNow(session.running);

  if (!summary) return <View className="h-[300px]" />;

  const minutes = Math.floor(summary.todaySeconds / 60);
  const missing = Math.max(summary.goalMinutes - minutes, 1);
  const progress = Math.min(summary.todaySeconds / Math.max(summary.goal, 1), 1);
  const clock = session.mode === "stopwatch" ? getElapsedMs(session, now) : getRemainingMs(session, now);

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between">
        <Text className="font-display text-[26px] uppercase text-contrast">Sequência</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Meta: ${summary.goalMinutes} minutos por dia. Mudar`} onPress={onEditGoal} className="min-h-9 flex-row items-center gap-1.5">
          <Pencil size={13} color={`${palette.contrast}bf`} />
          <Text className="font-sans text-sm text-contrast/75">Meta: {summary.goalMinutes} min/dia</Text>
        </Pressable>
      </View>

      <View className="flex-row items-center gap-3.5 border-b border-contrast/10 pb-4">
        <View className="items-center justify-center bg-interaction/15" style={{ width: 52, height: 52 }}>
          <DropIcon size={26} />
        </View>
        <View className="gap-1">
          <Text className="font-display text-6xl leading-[56px] text-contrast">
            {summary.current} <Text className="text-3xl text-contrast/80">{summary.current === 1 ? "DIA" : "DIAS"}</Text>
          </Text>
          <Text className="font-sans text-sm text-contrast/70">
            seguidos · recorde: {summary.best} {summary.best === 1 ? "dia" : "dias"}
          </Text>
        </View>
      </View>

      <View className="gap-2.5">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-display text-xl uppercase text-contrast">Hoje</Text>
          <Text className="font-sans text-sm text-contrast/75">
            {summary.metToday ? "meta batida" : `${minutes} de ${summary.goalMinutes} min`}
          </Text>
        </View>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: summary.goalMinutes, now: Math.min(minutes, summary.goalMinutes) }} className="h-1 bg-contrast/10">
          <View className="h-full bg-interaction" style={{ width: `${progress * 100}%` }} />
        </View>
        <Text className="font-sans text-[13px] text-contrast/65">
          {summary.metToday ? "Dia garantido. Continue lendo à vontade." : `Faltam ${missing} min para garantir hoje`}
        </Text>
      </View>

      <StreakWeek week={summary.week} today={summary.today} />

      <Pressable
        accessibilityRole="button"
        onPress={onOpenSession}
        className={`min-h-11 flex-row items-center justify-center gap-2 border ${session.running ? "border-danger bg-danger/10" : "border-contrast/25"}`}
      >
        <Timer size={16} color={session.running ? palette.danger : palette.contrast} />
        <Text className="font-sans-medium text-sm text-contrast">
          {session.running ? `Lendo · ${formatDuration(clock)}` : "Cronometrar leitura"}
        </Text>
      </Pressable>
    </View>
  );
}
