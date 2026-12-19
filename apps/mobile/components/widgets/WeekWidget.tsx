import { useState } from "react";
import { Text, View } from "react-native";

import { addDays, dateKeyToUtc, formatDuration, MAX_WEEKS_BACK, toMinutes, weekStartOf } from "@rainbound/core/streak/rules";
import type { loadWeekData } from "@rainbound/core/widgets/week";

import { useWidgetData } from "@/lib/widgets/data";
import { useReadingDays } from "@/lib/widgets/readingDays";

import StepButtons from "@/components/common/StepButtons";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const dayMonthFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

function weekTitle(offset: number, start: string) {
  if (offset === 0) return "Esta semana";
  if (offset === 1) return "Semana passada";

  return `Semana de ${dayMonthFormat.format(dateKeyToUtc(start))}`;
}

/*
 * "Minutos da semana" (o WeekCard do site): barras de segunda a domingo com
 * a meta tracejada; hoje soma o tempo ainda não enviado.
 * - wide: total, média, dias com a meta e a comparação com a semana
 *   anterior, com setas para as semanas passadas;
 * - tall: só esta semana, mais compacta.
 */
export default function WeekWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadWeekData>("week", variant, look);
  const reading = useReadingDays(query.data?.summary, query.data?.days);
  const [offset, setOffset] = useState(0);
  const isWide = variant === "wide";

  if (!reading) {
    return (
      <WidgetCard title={isWide ? "Esta semana" : "Semana"}>
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { summary, byDate } = reading;
  const today = summary.today;
  const weekOffset = isWide ? offset : 0;
  const start = addDays(weekStartOf(today), -7 * weekOffset);
  const week = WEEKDAYS.map((label, index) => {
    const date = addDays(start, index);
    const day = byDate.get(date);

    return { date, label, seconds: day?.seconds ?? 0, met: Boolean(day?.met), isToday: date === today, isFuture: date > today };
  });

  const elapsed = week.filter((day) => !day.isFuture);
  const total = elapsed.reduce((sum, day) => sum + day.seconds, 0);
  const metCount = elapsed.filter((day) => day.met).length;
  const average = elapsed.length > 0 ? total / elapsed.length : 0;
  /* Semana anterior até o mesmo dia da semana, para comparar igual com igual. */
  const previousTotal = Array.from({ length: elapsed.length }, (_, index) => byDate.get(addDays(start, index - 7))).reduce(
    (sum, day) => sum + (day?.seconds ?? 0),
    0,
  );
  const change = previousTotal > 0 ? Math.round(((total - previousTotal) / previousTotal) * 100) : null;
  const changeText = change === null ? "—" : change === 0 ? "igual" : `${change > 0 ? "+" : "−"}${Math.abs(change)}%`;

  /* Escala: a maior barra ou o dobro da meta, com folga para o rótulo. */
  const chartHeight = isWide ? 150 : 110;
  const scale = Math.max(summary.goalMinutes * 2, ...week.map((day) => toMinutes(day.seconds)), 1);
  const toHeight = (minutes: number) => (minutes / scale) * chartHeight * 0.82;

  const chart = (
    <View className="gap-1.5">
      <View style={{ height: chartHeight }} className="flex-row items-end gap-2">
        <View pointerEvents="none" className="absolute left-0 right-0 border-t border-dashed border-danger/80" style={{ bottom: toHeight(summary.goalMinutes) }} />
        {isWide && (
          <Text className="absolute right-0 font-sans text-[11px] text-danger" style={{ bottom: toHeight(summary.goalMinutes) + 2 }}>
            meta {summary.goalMinutes} min
          </Text>
        )}

        {week.map((day) => {
          const minutes = toMinutes(day.seconds);

          return (
            <View
              key={day.date}
              accessible
              accessibilityLabel={`${day.label}: ${day.isFuture ? "ainda não chegou" : formatDuration(day.seconds)}`}
              className="h-full flex-1 items-center justify-end gap-1"
            >
              {isWide && !day.isFuture && <Text className="font-sans text-[10px] text-contrast/70">{minutes}</Text>}
              <View
                className={`w-full ${day.isFuture ? "bg-contrast/10" : day.met ? "bg-interaction" : "bg-interaction/35"} ${day.isToday ? "border-2 border-contrast" : ""}`}
                style={{ height: day.isFuture ? 2 : Math.max(3, toHeight(minutes)) }}
              />
            </View>
          );
        })}
      </View>

      <View className="flex-row gap-2">
        {week.map((day) => (
          <Text key={day.date} className={`flex-1 text-center text-xs ${day.isToday ? "font-sans-semibold text-contrast" : "font-sans text-contrast/60"}`}>
            {isWide ? day.label : day.label.charAt(0).toUpperCase()}
          </Text>
        ))}
      </View>
    </View>
  );

  if (!isWide) {
    return (
      <WidgetCard label="Minutos da semana">
        <View className="flex-row items-baseline justify-between gap-3">
          <Text className="font-display text-[28px] uppercase text-contrast">Semana</Text>
          <Text className="font-display text-[28px] text-contrast">{formatDuration(total)}</Text>
        </View>

        {chart}

        <View className="flex-row justify-between gap-3 border-t border-contrast/10 pt-3">
          <Text className="font-sans text-sm text-contrast/60">média {formatDuration(average)}/dia</Text>
          {change !== null && (
            <Text className={`font-sans text-sm ${change > 0 ? "font-sans-semibold text-status-read" : "text-contrast/60"}`}>{changeText} que a anterior</Text>
          )}
        </View>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard label="Minutos da semana">
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="shrink font-display text-[28px] uppercase text-contrast">
          {weekTitle(offset, start)}
        </Text>
        <StepButtons
          previousLabel="Semana anterior"
          nextLabel="Próxima semana"
          canPrevious={offset < MAX_WEEKS_BACK}
          canNext={offset > 0}
          onPrevious={() => setOffset(offset + 1)}
          onNext={() => setOffset(offset - 1)}
        />
      </View>

      <View className="gap-1">
        <Text className="font-display text-5xl text-contrast">{formatDuration(total)}</Text>
        <Text className="font-sans text-xs text-contrast/60">{offset === 0 ? "lidos de segunda até hoje" : "lidos na semana"}</Text>
      </View>

      <View>
        <StatRow label="Média por dia" value={formatDuration(average)} />
        <StatRow label="Meta batida" value={`${metCount} de ${elapsed.length} dias`} />
        <StatRow label="Semana anterior" value={changeText} highlight={change !== null && change > 0} />
      </View>

      {chart}
    </WidgetCard>
  );
}

function StatRow({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View accessible className="flex-row justify-between gap-3 border-t border-contrast/10 py-2">
      <Text className="font-sans text-sm text-contrast/60">{label}</Text>
      <Text className={`font-sans-semibold text-sm ${highlight ? "text-status-read" : "text-contrast"}`}>{value}</Text>
    </View>
  );
}
