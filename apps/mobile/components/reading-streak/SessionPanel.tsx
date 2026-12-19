import { Pressable, Text, View } from "react-native";

import {
  formatDuration,
  getElapsedMs,
  getRemainingMs,
  isSessionActive,
  TIMER_PRESETS_MIN,
  type SessionMode,
} from "@rainbound/core/streak/session";

import { confirmFeedback, tapFeedback } from "@/lib/haptics";
import { sessionActions } from "@/lib/streak/store";
import { useNow, useSession } from "@/lib/streak/useStreak";

const MODES: { mode: SessionMode; label: string }[] = [
  { mode: "stopwatch", label: "Cronômetro" },
  { mode: "timer", label: "Timer" },
];

/*
 * "Cronometrar leitura" (na gaveta da sequência): cronômetro ou timer, o
 * relógio grande, as durações do timer e Começar/Pausar/Encerrar. O tempo
 * conta na sequência e continua com a gaveta (ou o app) fechada. No
 * widget Sessão (`inWidget`), sem o título (o cartão já tem o dele).
 */
export default function SessionPanel({ bookTitle, inWidget = false }: { bookTitle?: string; inWidget?: boolean }) {
  const session = useSession();
  const now = useNow(session.running);
  const active = isSessionActive(session);
  const finished = session.finishedAt !== null;
  const isTimer = session.mode === "timer";
  const clock = isTimer ? getRemainingMs(session, now) : getElapsedMs(session, now);
  const timerProgress = isTimer && session.runMs > 0 ? 1 - clock / session.runMs : 0;

  const caption = finished
    ? "Tempo! Bom momento para uma pausa."
    : [
        isTimer ? `restam de ${Math.round(session.runMs / 60_000)} min` : "conta o tempo desta leitura",
        bookTitle ? `lendo ${bookTitle}` : null,
      ]
        .filter(Boolean)
        .join(" · ");

  return (
      <View className="gap-4">
        {!inWidget && <Text className="font-display text-[26px] uppercase text-contrast">Cronometrar leitura</Text>}

        <View accessibilityRole="radiogroup" className="flex-row bg-darkest p-[3px]">
          {MODES.map(({ mode, label }) => {
            const selected = session.mode === mode;

            return (
              <Pressable
                key={mode}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, disabled: session.running }}
                disabled={session.running}
                onPress={() => {
                  tapFeedback();
                  sessionActions.setMode(mode);
                }}
                className={`h-[38px] flex-1 items-center justify-center ${selected ? "bg-secondary" : ""}`}
              >
                <Text className={`text-sm ${selected ? "font-sans-semibold text-contrast" : "font-sans text-contrast/75"}`}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View className="items-center gap-1.5">
          <Text accessibilityRole="timer" className="font-display text-[84px] leading-[88px] text-contrast">
            {formatDuration(clock)}
          </Text>
          <Text numberOfLines={1} className="font-sans text-[13px] text-contrast/75">{caption}</Text>
        </View>

        {isTimer && (
          <View className="h-1.5 bg-darkest">
            <View className="h-full bg-interaction" style={{ width: `${Math.min(Math.max(timerProgress, 0), 1) * 100}%` }} />
          </View>
        )}

        {isTimer && !active && !finished && (
          <View className="flex-row gap-1.5">
            {TIMER_PRESETS_MIN.map((minutes, index) => {
              const selected = session.durationMs === minutes * 60_000;

              return (
                <Pressable
                  key={minutes}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    tapFeedback();
                    sessionActions.setDuration(minutes);
                  }}
                  className={`h-[38px] flex-1 items-center justify-center border border-contrast/30 ${selected ? "bg-contrast/15" : ""}`}
                >
                  <Text className="font-sans text-[13px] text-contrast">{index === TIMER_PRESETS_MIN.length - 1 ? `${minutes} min` : minutes}</Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {finished ? (
          <View className="flex-row gap-2">
            <SheetButton label="Fechar" onPress={sessionActions.dismissFinished} />
            <SheetButton label="Mais 5 min" primary onPress={() => sessionActions.extend(5)} />
          </View>
        ) : active ? (
          <View className="flex-row gap-2">
            <SheetButton label="Encerrar" onPress={sessionActions.reset} />
            {session.running ? (
              <SheetButton label="Pausar" primary onPress={sessionActions.pause} />
            ) : (
              <SheetButton label="Continuar" primary onPress={sessionActions.start} />
            )}
          </View>
        ) : (
          <SheetButton label="Começar" primary onPress={sessionActions.start} />
        )}

        <Text className="font-sans text-xs leading-4 text-contrast/70">
          {inWidget
            ? "Conta na sequência. O tempo continua com o app fechado, e a gota no topo mostra que há uma sessão rodando."
            : "Conta na sequência. Pode fechar a gaveta: o tempo continua, e a gota no topo mostra que há uma sessão rodando."}
        </Text>
      </View>
  );
}

function SheetButton({ label, onPress, primary = false }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        confirmFeedback();
        onPress();
      }}
      className={`h-[52px] flex-1 items-center justify-center ${primary ? "bg-danger" : "border-2 border-contrast/30"}`}
    >
      <Text className={`font-display uppercase ${primary ? "text-[22px] text-primary" : "text-xl text-contrast"}`}>{label}</Text>
    </Pressable>
  );
}
