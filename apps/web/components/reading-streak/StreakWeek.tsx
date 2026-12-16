"use client";

import { Droplet } from "lucide-react";
import { useState } from "react";

import { dateKeyToUtc, toMinutes, type StreakDay } from "@rainbound/core/streak/rules";

const weekdayFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "narrow",
  timeZone: "UTC",
});

const longFormat = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

type StreakWeekProps = {
  week: StreakDay[];
  today: string;
  size?: "md" | "sm";
};

/*
 * Últimos 7 dias: gota cheia nos dias garantidos; hoje fica tracejado até
 * bater a meta. Batida com a semana na tela, o quadrado de hoje enche de
 * baixo e a gota aparece (.day-fill-up); ao abrir, já vem cheio.
 */
export default function StreakWeek({ week, today, size = "md" }: StreakWeekProps) {
  const todayMet = week.some((day) => day.date === today && day.met);
  const [wasMet, setWasMet] = useState(todayMet);
  const [justFilled, setJustFilled] = useState(false);

  if (todayMet !== wasMet) {
    setWasMet(todayMet);
    setJustFilled(todayMet);
  }

  return (
    <ol className={`grid grid-cols-7 ${size === "md" ? "gap-1.5" : "gap-1"}`}>
      {week.map((day) => {
        const isToday = day.date === today;
        const date = dateKeyToUtc(day.date);
        const description = `${longFormat.format(date)}: ${
          day.met ? "meta batida" : `${toMinutes(day.seconds)} min lidos`
        }`;

        return (
          <li
            key={day.date}
            title={description}
            className="flex flex-col items-center gap-1.5"
          >
            <span className="sr-only">{description}</span>
            <span
              aria-hidden="true"
              className={[
                "flex aspect-square w-full items-center justify-center",
                size === "md" ? "max-w-10" : "max-w-9",
                day.met
                  ? isToday && justFilled
                    ? "day-fill-up text-primary"
                    : "bg-interaction text-primary"
                  : isToday
                    ? "border-2 border-dashed border-interaction text-interaction"
                    : "bg-contrast/10",
              ].join(" ")}
            >
              {day.met && (
                <Droplet size={size === "md" ? 16 : 14} fill="currentColor" strokeWidth={1.5} />
              )}
            </span>
            <span
              aria-hidden="true"
              className={
                isToday
                  ? "text-[11px] font-semibold text-contrast"
                  : "text-[11px] uppercase text-contrast/60"
              }
            >
              {isToday ? "Hoje" : weekdayFormat.format(date)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
