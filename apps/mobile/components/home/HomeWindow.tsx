import { Pause, Play } from "lucide-react-native";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import NotificationBell from "@/components/notifications/NotificationBell";
import { describeNow } from "@/lib/home/describe";
import palette from "@/theme/palette";

import AccountButton from "./AccountButton";
import RainWindow from "@/components/rain-window/RainWindow";
import StreakChip from "@/components/reading-streak/StreakChip";
import { isSkyBright, useSkyHour } from "@/components/rain-window/useSkyHour";

/* Altura do vidro abaixo da barra do celular (o vidro sobe por trás dela). */
export const WINDOW_HEIGHT = 400;
/* Peitoril: o tampo visto de cima e a frente da tábua. */
const SILL_TOP = 7;
const SILL_FRONT = 16;
/* Tom mais claro da madeira, para o tampo que pega a luz da janela. */
const SILL_TOP_COLOR = "#3b2a2e";

/* O título "escrito" no vidro: claro, com um brilho em volta. */
const GLASS_TEXT = { color: "#f4f6ea", textShadowColor: "rgba(255, 255, 255, 0.35)", textShadowRadius: 18 } as const;

/*
 * O topo do Início: a janela de vidro embaçado de ponta a ponta, subindo
 * por trás da hora e da bateria do celular, com a
 * gota da sequência, o sino e o avatar sobre o vidro, a saudação como se
 * estivesse escrita nele e o peitoril embaixo. A profundidade vem do vão
 * na parede (sombra nas bordas), do peitoril em dois planos e do lado de
 * fora andando mais devagar ao rolar. Tocar no vidro (ou no
 * botão) pausa e retoma a chuva.
 */
export default function HomeWindow({
  paused,
  onTogglePause,
  onOpenStreak,
  scrollY,
}: {
  paused: boolean;
  /* Rolagem do Início, para o lado de fora andar mais devagar (paralaxe). */
  scrollY?: SharedValue<number>;
  onTogglePause: () => void;
  onOpenStreak: () => void;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { greeting, date } = describeNow();
  const brightSky = isSkyBright(useSkyHour());

  return (
    <View>
      <View style={{ height: insets.top + WINDOW_HEIGHT }}>
        <RainWindow width={width} height={insets.top + WINDOW_HEIGHT} paused={paused} scrollY={scrollY} />
        {/* O vão da janela na parede: sombra por dentro das bordas, mais funda embaixo, junto do peitoril. */}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: 0,
            boxShadow: [
              "inset 0 -26px 30px -8px rgba(5, 8, 12, 0.55)",
              "inset 16px 0 22px -10px rgba(5, 8, 12, 0.45)",
              "inset -16px 0 22px -10px rgba(5, 8, 12, 0.45)",
            ].join(", "),
          }}
        />
        {/* Sombra (à noite) ou clarão (de dia) atrás da hora e da bateria, para os ícones lerem bem. */}
        <Svg pointerEvents="none" width={width} height={insets.top + 40} style={{ position: "absolute", top: 0 }}>
          <Defs>
            <LinearGradient id="statusShade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={brightSky ? "#ffffff" : palette.darkest} stopOpacity={brightSky ? 0.3 : 0.6} />
              <Stop offset="1" stopColor={brightSky ? "#ffffff" : palette.darkest} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={insets.top + 40} fill="url(#statusShade)" />
        </Svg>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onTogglePause}
          style={{ position: "absolute", inset: 0 }}
        />

        <View pointerEvents="box-none" style={{ position: "absolute", left: 12, right: 8, top: insets.top + 10 }} className="flex-row items-center justify-between">
          <StreakChip onPress={onOpenStreak} />
          <View pointerEvents="box-none" className="flex-row items-center">
            <NotificationBell />
            <AccountButton />
          </View>
        </View>

        <View pointerEvents="none" style={{ position: "absolute", left: 22, right: 22, top: insets.top + 80 }} className="gap-3">
          <Text className="font-sans-semibold text-xs uppercase tracking-[2px]" style={{ color: "#ffe1dc" }}>
            {greeting} · {date}
          </Text>
          <Text className="font-display text-[50px] uppercase leading-[58px]" style={GLASS_TEXT}>
            Seu cantinho{"\n"}de leitura
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={paused ? "Retomar a chuva" : "Pausar a chuva"}
          onPress={onTogglePause}
          style={{ position: "absolute", right: 22, bottom: 24 }}
          className="h-11 w-11 items-center justify-center border border-contrast/25 bg-darkest/50"
        >
          {paused ? <Play size={16} color={palette.contrast} /> : <Pause size={16} color={palette.contrast} />}
        </Pressable>
      </View>
      {/* Peitoril: o tampo (mais claro, pega a luz) com a aresta acesa, a frente da tábua e a sombra que ela joga embaixo. */}
      <View style={{ height: SILL_TOP, backgroundColor: SILL_TOP_COLOR, boxShadow: "0 -3px 6px rgba(0, 0, 0, 0.35)" }} />
      <View style={{ height: 1, backgroundColor: "rgba(255, 225, 220, 0.18)" }} />
      <View
        style={{
          height: SILL_FRONT,
          backgroundColor: palette.plank,
          boxShadow: "0 6px 0 rgba(0, 0, 0, 0.45), inset 0 -4px 6px rgba(0, 0, 0, 0.35)",
        }}
      />
    </View>
  );
}
