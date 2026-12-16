import { dateKeyToUtc, formatDays, formatDuration } from "@rainbound/core/streak/rules";

import WidgetCard from "./WidgetCard";
import type { loadRecordsData } from "@rainbound/core/widgets/records";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/* O dia guardado é uma data (meia-noite UTC): formata em UTC para não voltar um dia. */
const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/*
 * "Recordes": números de todo o tempo, dos registros da sequência
 * (ReadingDay): horas lidas, dias com leitura, o maior dia, a média nos
 * dias lidos, o dia da semana com mais tempo e a maior sequência.
 * wide: quadros lado a lado; tall: uma linha por número.
 */
export default async function RecordsWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { records } = await loadWidgetData<typeof loadRecordsData>("records", { variant, look, owner, isOwner });

  if (records.daysRead === 0) {
    return (
      <WidgetCard title="Recordes">
        <p className="text-sm text-contrast/60">Ainda sem tempo de leitura registrado.</p>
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
    {
      label: "dia em que mais lê",
      value: records.favoriteWeekday === null ? "–" : WEEKDAYS[records.favoriteWeekday],
    },
    { label: "maior sequência", value: formatDays(records.bestStreak) },
  ];

  if (variant === "tall") {
    return (
      <WidgetCard title="Recordes">
        <dl className="flex flex-col">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex items-baseline justify-between gap-3 border-t border-contrast/10 py-2 first:border-t-0"
            >
              <dt className="min-w-0 text-sm text-contrast/70">{item.label}</dt>
              <dd className="title-shelf shrink-0 text-2xl tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </WidgetCard>
    );
  }

  return (
    <WidgetCard title="Recordes">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse gap-1 bg-darkest/40 px-3 py-3">
            <dt className="text-xs text-contrast/60">{item.label}</dt>
            <dd className="title-shelf text-3xl tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>
    </WidgetCard>
  );
}
