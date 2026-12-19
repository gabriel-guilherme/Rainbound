import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, Text, View } from "react-native";

import { buildActivityWeeks, yearTotals, type ActivityWeek } from "@rainbound/core/streak/activityGrid";
import { addDays, formatDuration, weekdayOf } from "@rainbound/core/streak/rules";
import type { loadActivityData } from "@rainbound/core/widgets/activity";

import { useWidgetData } from "@/lib/widgets/data";
import { useReadingDays } from "@/lib/widgets/readingDays";
import palette from "@/theme/palette";

import StepButtons from "@/components/common/StepButtons";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const RECENT_WEEKS = 17;
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/* Do nível 0 (sem leitura) ao 4: as cores do site. */
const LEVEL_COLORS = [`${palette.contrast}12`, `${palette.interaction}4d`, `${palette.interaction}8c`, `${palette.interaction}cc`, palette["status-read"]];
const CELL = 12;
const GAP = 3;

/* "84 h" a partir de 10 horas; abaixo disso, "2h 14min". */
function formatTotal(seconds: number) {
  return seconds >= 10 * 3600 ? `${Math.floor(seconds / 3600)} h` : formatDuration(seconds);
}

/*
 * "Atividade do ano" (o ActivityCard do site): um quadradinho por dia, mais
 * forte quanto mais leu em relação à meta; hoje soma o tempo ainda não
 * enviado.
 * - wide: o ano inteiro, rolando de lado (abre no fim), com setas para os
 *   anos anteriores;
 * - tall: os últimos 4 meses.
 */
export default function ActivityWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadActivityData>("activity", variant, look);
  const reading = useReadingDays(query.data?.summary, query.data?.days);
  const [year, setYear] = useState<number | null>(null);

  if (!reading || !query.data) {
    return (
      <WidgetCard title="Atividade">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { summary, goal, byDate } = reading;
  const today = summary.today;
  const currentYear = Number(today.slice(0, 4));
  const firstYear = Math.min(Number(query.data.days[0]?.date.slice(0, 4) ?? currentYear), currentYear);

  if (variant === "tall") {
    const totals = yearTotals(byDate, currentYear);
    const weeks = buildActivityWeeks({ from: addDays(today, -weekdayOf(today) - 7 * (RECENT_WEEKS - 1)), to: today, today, days: byDate, goal });

    return (
      <WidgetCard title="Atividade">
        <View className="flex-row gap-7 border-b border-contrast/10 pb-4">
          <Stat value={formatTotal(totals.seconds)} label={`em ${currentYear}`} />
          <Stat value={String(totals.readDays)} label="dias lendo" />
        </View>

        <View className="gap-2">
          <Text className="font-sans text-xs text-contrast/60">Últimos 4 meses</Text>
          <Grid weeks={weeks} label={`Leitura dos últimos 4 meses: ${totals.readDays} dias com leitura em ${currentYear}`} />
        </View>
      </WidgetCard>
    );
  }

  const shownYear = year ?? currentYear;
  const totals = yearTotals(byDate, shownYear);
  const weeks = buildActivityWeeks({ from: `${shownYear}-01-01`, to: `${shownYear}-12-31`, today, days: byDate, goal });

  return (
    <WidgetCard label="Atividade do ano">
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="shrink font-display text-[28px] uppercase text-contrast">
          Atividade de {shownYear}
        </Text>
        <StepButtons
          previousLabel="Ano anterior"
          nextLabel="Próximo ano"
          canPrevious={shownYear > firstYear}
          canNext={shownYear < currentYear}
          onPrevious={() => setYear(shownYear - 1)}
          onNext={() => setYear(shownYear + 1)}
        />
      </View>

      <View className="flex-row flex-wrap gap-x-8 gap-y-3">
        <Stat value={formatTotal(totals.seconds)} label="lidas no ano" />
        <Stat value={String(totals.readDays)} label="dias com leitura" />
        <Stat value={String(totals.metDays)} label="com a meta batida" />
      </View>

      <YearGrid key={shownYear} weeks={weeks} label={`Leitura de ${shownYear}: ${totals.readDays} dias com leitura`} scrollToEnd={shownYear === currentYear} />
    </WidgetCard>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View accessible className="gap-1">
      <Text className="font-display text-4xl text-contrast">{value}</Text>
      <Text className="font-sans text-xs text-contrast/60">{label}</Text>
    </View>
  );
}

/* Quadradinhos em colunas de semana (domingo em cima). */
function Grid({ weeks, label }: { weeks: ActivityWeek[]; label: string }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} className="flex-row" style={{ gap: GAP }}>
      {weeks.map((week) => (
        <View key={week.start} style={{ gap: GAP }}>
          {week.cells.map((cell) => (
            <View
              key={cell.date}
              style={{
                width: CELL,
                height: CELL,
                backgroundColor: cell.state === "outside" ? "transparent" : cell.state === "future" ? `${palette.contrast}08` : LEVEL_COLORS[cell.level],
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/* O ano inteiro, com os meses em cima e os dias da semana ao lado; no ano atual, abre mostrando hoje. */
function YearGrid({ weeks, label, scrollToEnd }: { weeks: ActivityWeek[]; label: string; scrollToEnd: boolean }) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  return (
    <View className="gap-2">
      <View className="flex-row gap-1.5">
        <View importantForAccessibility="no-hide-descendants" style={{ marginTop: CELL + 6, gap: GAP }}>
          {["", "seg", "", "qua", "", "sex", ""].map((day, index) => (
            <Text key={index} className="font-sans text-[9px] text-contrast/60" style={{ height: CELL, lineHeight: CELL }}>
              {day}
            </Text>
          ))}
        </View>

        <ScrollView
          ref={scrollRef}
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => {
            if (scrollToEnd) scrollRef.current?.scrollToEnd({ animated: false });
          }}
        >
          <View className="gap-1.5">
            <View importantForAccessibility="no-hide-descendants" className="flex-row" style={{ gap: GAP, height: CELL }}>
              {weeks.map((week) => (
                <View key={week.start} style={{ width: CELL, overflow: "visible" }}>
                  {week.month !== null && (
                    <Text numberOfLines={1} className="absolute font-sans text-[10px] text-contrast/60" style={{ width: 30 }}>
                      {MONTHS[week.month]}
                    </Text>
                  )}
                </View>
              ))}
            </View>
            <Grid weeks={weeks} label={label} />
          </View>
        </ScrollView>
      </View>

      <View importantForAccessibility="no-hide-descendants" className="flex-row items-center justify-end gap-1">
        <Text className="font-sans text-[11px] text-contrast/60">menos</Text>
        {LEVEL_COLORS.map((color) => (
          <View key={color} style={{ width: 11, height: 11, backgroundColor: color }} />
        ))}
        <Text className="font-sans text-[11px] text-contrast/60">mais</Text>
      </View>
    </View>
  );
}
