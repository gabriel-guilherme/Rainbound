import { Pressable, Text, View } from "react-native";

import { useSession, useStreakSummary } from "@/lib/streak/useStreak";
import palette from "@/theme/palette";

import DropIcon from "./DropIcon";

/*
 * A gota no vidro: dias seguidos e quanto de hoje já foi lido (a barrinha).
 * Com a sessão rodando, ganha um ponto. Tocar abre a gaveta da sequência.
 */
export default function StreakChip({ onPress }: { onPress: () => void }) {
  const summary = useStreakSummary();
  const session = useSession();

  if (!summary) return <View className="h-11 w-16" />;

  const progress = Math.min(summary.todaySeconds / Math.max(summary.goal, 1), 1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sequência: ${summary.current} ${summary.current === 1 ? "dia" : "dias"}${summary.metToday ? ", hoje garantido" : ""}${session.running ? ", sessão rodando" : ""}. Ver a sequência`}
      onPress={onPress}
      className="h-11 flex-row items-center gap-2 border border-contrast/20 bg-darkest/55 px-3"
    >
      <DropIcon size={14} color={summary.metToday ? palette["status-read"] : palette.contrast} filled={summary.metToday} />
      <View className="gap-1">
        <Text className="font-display text-xl leading-5 text-contrast">{summary.current}</Text>
        <View className="h-[3px] w-8 bg-contrast/20">
          <View className="h-full bg-interaction" style={{ width: `${progress * 100}%` }} />
        </View>
      </View>
      {session.running && <View className="h-2 w-2 rounded-full bg-danger" />}
    </Pressable>
  );
}
