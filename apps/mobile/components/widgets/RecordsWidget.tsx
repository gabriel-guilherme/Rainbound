import { Text, View } from "react-native";

import { dateKeyToUtc, formatDays, formatDuration } from "@rainbound/core/streak/rules";
import type { loadRecordsData } from "@rainbound/core/widgets/records";

import { useWidgetData } from "@/lib/widgets/data";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
/* O dia guardado é uma data (meia-noite UTC): formata em UTC para não voltar um dia. */
const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/*
 * "Recordes": números de todo o tempo, dos registros da sequência: horas
 * lidas, dias com leitura, o maior dia, a média nos dias lidos, o dia da
 * semana com mais tempo e a maior sequência.
 * - wide: quadros em grade (dois por linha no celular);
 * - tall: uma linha por número.
 */
export default function RecordsWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadRecordsData>("records", variant, look);

  if (!query.data) {
    return (
      <WidgetCard title="Recordes">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { records } = query.data;

  if (records.daysRead === 0) {
    return (
      <WidgetCard title="Recordes">
        <Text className="font-sans text-sm text-contrast/70">Ainda sem tempo de leitura registrado.</Text>
      </WidgetCard>
    );
  }

  const items = [
    { label: "lidas no total", value: formatDuration(records.totalSeconds) },
    { label: "com leitura", value: formatDays(records.daysRead) },
    {
      label: records.bestDay ? `maior dia (${dayFormatter.format(dateKeyToUtc(records.bestDay.date))})` : "maior dia",
      value: records.bestDay ? formatDuration(records.bestDay.seconds) : "–",
    },
    { label: "em média por dia lido", value: formatDuration(records.averageSeconds) },
    { label: "dia em que mais lê", value: records.favoriteWeekday === null ? "–" : WEEKDAYS[records.favoriteWeekday] },
    { label: "maior sequência", value: formatDays(records.bestStreak) },
  ];

  if (variant === "tall") {
    return (
      <WidgetCard title="Recordes">
        <View>
          {items.map((item, index) => (
            <View key={item.label} accessible className={`flex-row items-baseline justify-between gap-3 py-2 ${index > 0 ? "border-t border-contrast/10" : ""}`}>
              <Text className="min-w-0 shrink font-sans text-sm text-contrast/75">{item.label}</Text>
              <Text className="font-display text-2xl text-contrast">{item.value}</Text>
            </View>
          ))}
        </View>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard title="Recordes">
      <View className="flex-row flex-wrap gap-2">
        {items.map((item) => (
          <View key={item.label} accessible className="gap-1 bg-darkest/40 px-3 py-3" style={{ width: "48.5%" }}>
            <Text className="font-display text-[28px] text-contrast">{item.value}</Text>
            <Text className="font-sans text-xs text-contrast/60">{item.label}</Text>
          </View>
        ))}
      </View>
    </WidgetCard>
  );
}
