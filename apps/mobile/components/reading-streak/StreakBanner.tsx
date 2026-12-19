import * as Haptics from "expo-haptics";
import { X } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { STREAK_MILESTONES } from "@rainbound/core/streak/rules";

import { dismissJustMet } from "@/lib/streak/store";
import { useJustMet, useStreakSummary } from "@/lib/streak/useStreak";
import palette from "@/theme/palette";

import DropIcon from "./DropIcon";

const AUTO_CLOSE_MS = 7000;
const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

/* Gota caindo dentro do aviso (só nos marcos da sequência, como no site). */
function MilestoneDrop({ left, delay }: { left: `${number}%`; delay: number }) {
  const y = useSharedValue(-14);

  useEffect(() => {
    y.value = withDelay(delay, withRepeat(withTiming(90, { duration: 900, easing: Easing.in(Easing.quad) }), -1));
  }, [delay, y]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return <Animated.View style={[{ position: "absolute", top: 0, left, width: 2, height: 12, backgroundColor: palette["status-read"], opacity: 0.8 }, style]} />;
}

/*
 * "Dia garantido!" descendo do topo quando a meta de hoje é batida: vibra,
 * chove nos marcos e some sozinho (ou no X).
 */
export default function StreakBanner() {
  const insets = useSafeAreaInsets();
  const justMet = useJustMet();
  const summary = useStreakSummary();
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(-160);

  useEffect(() => {
    if (!justMet) return;

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    offset.value = withTiming(0, { duration: reduceMotion ? 0 : 280, easing: EASE });

    const timeout = setTimeout(dismissJustMet, AUTO_CLOSE_MS);

    return () => clearTimeout(timeout);
  }, [justMet, offset, reduceMotion]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  if (!justMet || !summary) return null;

  const days = summary.current;
  const milestone = STREAK_MILESTONES.includes(days);

  const close = () => {
    offset.value = withTiming(-160, { duration: reduceMotion ? 0 : 200, easing: EASE });
    setTimeout(dismissJustMet, reduceMotion ? 0 : 200);
  };

  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[{ position: "absolute", left: 12, right: 12, top: insets.top + 8, zIndex: 20, boxShadow: "4px 4px 0 rgba(0,0,0,0.5)" }, style]}
      className="flex-row items-center gap-3 overflow-hidden border border-contrast/15 bg-primary py-3 pl-3.5 pr-2"
    >
      {milestone && !reduceMotion && (
        <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
          <MilestoneDrop left="18%" delay={0} />
          <MilestoneDrop left="46%" delay={300} />
          <MilestoneDrop left="71%" delay={600} />
        </View>
      )}
      <View className="h-9 w-9 items-center justify-center bg-interaction/15">
        <DropIcon size={18} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-display text-xl uppercase text-contrast">Dia garantido!</Text>
        <Text className="font-sans text-[13px] text-contrast/75">
          {days} {days === 1 ? "dia seguido" : "dias seguidos"}. Continue lendo à vontade.
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar o aviso" onPress={close} className="h-11 w-11 items-center justify-center">
        <X size={16} color={palette.contrast} />
      </Pressable>
    </Animated.View>
  );
}
