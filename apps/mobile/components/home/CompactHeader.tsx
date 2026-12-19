import { Text, View, useWindowDimensions } from "react-native";
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import NotificationBell from "@/components/notifications/NotificationBell";
import palette from "@/theme/palette";

import AccountButton from "./AccountButton";
import RainWindow from "@/components/rain-window/RainWindow";
import StreakChip from "@/components/reading-streak/StreakChip";

/*
 * A janela encolhida: ao rolar o Início para além do topo, uma faixa de
 * chuva (escurecida, também atrás da hora do celular) fica presa em cima
 * com o título, a gota, o sino e o avatar, e uma tábua embaixo.
 */
export default function CompactHeader({
  scrollY,
  from,
  shown,
  paused,
  onOpenStreak,
}: {
  scrollY: SharedValue<number>;
  /* A partir de quanto rolado ela aparece. */
  from: number;
  shown: boolean;
  paused: boolean;
  onOpenStreak: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const height = 64;

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [from - 60, from], [0, 1], "clamp"),
    transform: [{ translateY: interpolate(scrollY.value, [from - 60, from], [-12, 0], "clamp") }],
  }));

  return (
    <Animated.View pointerEvents={shown ? "box-none" : "none"} style={[{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 10 }, style]}>
      <View style={{ height: insets.top + height, overflow: "hidden" }}>
        <RainWindow width={width} height={insets.top + height} paused={paused || !shown} fogged={false} />
        <View pointerEvents="none" style={{ position: "absolute", inset: 0, backgroundColor: "rgba(8, 12, 13, 0.5)" }} />
        <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 8, bottom: 8 }} className="flex-row items-center justify-between">
          <Text className="font-display text-[30px] uppercase text-contrast">Início</Text>
          <View className="flex-row items-center gap-1">
            <StreakChip onPress={onOpenStreak} />
            <NotificationBell />
            <AccountButton size={30} />
          </View>
        </View>
      </View>
      <View style={{ height: 12, backgroundColor: palette.plank }} />
    </Animated.View>
  );
}
