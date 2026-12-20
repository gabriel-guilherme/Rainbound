import { Droplet, Timer } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import type { PageInfo, ReadingDirection } from "@rainbound/core/reading/readerRules";
import { formatDuration, getElapsedMs, getRemainingMs, isSessionActive } from "@rainbound/core/streak/session";
import { formatDays, toMinutes } from "@rainbound/core/streak/rules";

import { alpha, type ReaderColors } from "@/lib/reader/themes";
import { useNow, useSession, useStreakSummary } from "@/lib/streak/useStreak";

function clock() {
  return new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/* Hora do aparelho. */
function CurrentTime({ colors }: { colors: ReaderColors }) {
  const [time, setTime] = useState(clock);

  useEffect(() => {
    const interval = setInterval(() => setTime(clock()), 15_000);

    return () => clearInterval(interval);
  }, []);

  return <Text className="font-sans text-xs" style={{ color: alpha(colors.text, 0.55) }}>{time}</Text>;
}

/* O anel do site: enche com os minutos de hoje em volta da gota; com a meta batida, a gota cheia num círculo. */
function StreakRing({ progress, met, colors, size = 22 }: { progress: number; met: boolean; colors: ReaderColors; size?: number }) {
  const icon = Math.round(size / 2);

  if (met) {
    return (
      <View className="items-center justify-center rounded-full" style={{ width: size, height: size, backgroundColor: colors.accent }}>
        <Droplet size={icon} color={colors.bar} fill={colors.bar} strokeWidth={1.5} />
      </View>
    );
  }

  const radius = (size - 3) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <View className="items-center justify-center" style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={2} stroke={alpha(colors.text, 0.15)} />
        <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={2} stroke={colors.accent} strokeDasharray={`${circumference * progress} ${circumference}`} />
      </Svg>
      <Droplet size={icon} color={colors.accent} fill={colors.accent} strokeWidth={1.5} />
    </View>
  );
}

/* Sequência no rodapé: antes da meta, o anel com os minutos ("6/10"); depois, os dias seguidos. */
function StreakButton({ colors, onPress }: { colors: ReaderColors; onPress: () => void }) {
  const summary = useStreakSummary();

  if (!summary) return null;

  const minutes = toMinutes(summary.todaySeconds);
  const progress = Math.min(summary.todaySeconds / Math.max(summary.goal, 1), 1);
  const label = summary.metToday ? `Sequência: ${formatDays(summary.current)}, meta de hoje batida` : `Sequência: ${minutes} de ${summary.goalMinutes} minutos hoje`;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} className="h-8 flex-row items-center gap-1.5 px-2">
      <StreakRing progress={progress} met={summary.metToday} colors={colors} />
      <Text className="font-sans text-xs" style={{ color: summary.metToday ? colors.text : alpha(colors.text, 0.7) }}>
        {summary.metToday ? summary.current : `${minutes}/${summary.goalMinutes}`}
      </Text>
    </Pressable>
  );
}

/* Cronômetro e timer: o relógio; com a sessão em andamento, o tempo dela. */
function SessionButton({ colors, onPress }: { colors: ReaderColors; onPress: () => void }) {
  const session = useSession();
  const active = isSessionActive(session);
  const now = useNow(session.running);
  const time = active ? formatDuration(session.mode === "timer" ? getRemainingMs(session, now) : getElapsedMs(session, now)) : null;
  const label = time ? `Sessão de leitura: ${session.mode === "timer" ? "timer" : "cronômetro"}, ${time}${session.running ? "" : " (pausado)"}` : "Sessão de leitura";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={4}
      className="h-8 flex-row items-center gap-1.5 px-2"
      style={{ backgroundColor: time ? alpha(colors.text, 0.1) : "transparent", opacity: time && !session.running ? 0.7 : 1 }}
    >
      <Timer size={16} color={time ? colors.danger : alpha(colors.text, 0.6)} />
      {time && <Text className="font-sans-semibold text-sm" style={{ color: colors.danger }}>{time}</Text>}
    </Pressable>
  );
}

/*
 * Rodapé do leitor, o mesmo do site no celular: hora | página atual com a
 * barra de progresso (no meio) | sequência e sessão. Cada parte some pelas
 * configurações. No EPUB, "página" é uma posição de cerca de 1024 caracteres
 * (não muda com o tamanho do texto).
 */
export default function ReaderFooter({
  pageInfo,
  direction,
  colors,
  showClock,
  showSession,
  showStreak,
  onStreak,
  onSession,
}: {
  pageInfo: PageInfo;
  direction: ReadingDirection;
  colors: ReaderColors;
  showClock: boolean;
  showSession: boolean;
  showStreak: boolean;
  onStreak: () => void;
  onSession: () => void;
}) {
  const { currentPage, totalPages, progress } = pageInfo;

  return (
    <View className="h-10 flex-row items-center justify-between px-3">
      <View>{showClock && <CurrentTime colors={colors} />}</View>

      {totalPages > 0 && (
        <View pointerEvents="none" className="absolute inset-y-0 left-0 right-0 items-center justify-center">
          <View className="gap-1.5">
            <View className="flex-row items-baseline justify-center gap-2 px-4">
              <Text className="font-display-bold text-base uppercase tracking-wide" style={{ color: alpha(colors.text, 0.85) }}>
                Página {currentPage} <Text style={{ color: alpha(colors.text, 0.4) }}>de</Text> {totalPages}
              </Text>
              <Text className="font-sans text-xs" style={{ color: alpha(colors.text, 0.4) }}>
                {progress}%
              </Text>
            </View>
            <View className="h-0.5 overflow-hidden" style={{ backgroundColor: alpha(colors.text, 0.1) }}>
              <View className="h-full" style={{ width: `${progress}%`, backgroundColor: colors.danger, alignSelf: direction === "rtl" ? "flex-end" : "flex-start" }} />
            </View>
          </View>
        </View>
      )}

      <View className="flex-row items-center gap-0.5">
        {showStreak && <StreakButton colors={colors} onPress={onStreak} />}
        {showSession && <SessionButton colors={colors} onPress={onSession} />}
      </View>
    </View>
  );
}
