import { Text, View } from "react-native";

import SessionPanel from "@/components/reading-streak/SessionPanel";
import { useNow } from "@/lib/streak/useStreak";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";

const timeFormatter = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const longDate = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const shortDate = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" });

/*
 * "Sessão": o relógio e o cronômetro/timer de leitura. É a mesma sessão da
 * gaveta da gota (lib/streak/store): o que começou lá continua aqui. Roda
 * só no aparelho, sem dados da API.
 */
export default function SessionWidget({ variant }: Pick<WidgetProps, "variant">) {
  const now = useNow(true);
  const date = (variant === "wide" ? longDate : shortDate).format(now);

  return (
    <WidgetCard title="Sessão">
      <View accessible className="flex-row items-baseline justify-between gap-3 border-b border-contrast/10 pb-3">
        <Text className="font-display text-5xl text-contrast">{timeFormatter.format(now)}</Text>
        <Text className="shrink font-sans text-sm capitalize text-contrast/70">{date}</Text>
      </View>

      <SessionPanel inWidget />
    </WidgetCard>
  );
}
