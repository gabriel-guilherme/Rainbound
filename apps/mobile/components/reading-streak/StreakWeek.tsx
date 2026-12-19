import { Text, View } from "react-native";

import type { StreakDay } from "@rainbound/core/streak/rules";

import palette from "@/theme/palette";

import DropIcon from "./DropIcon";

const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

function weekdayOf(date: string) {
  const [year, month, day] = date.split("-").map(Number);

  return WEEKDAYS[new Date(year, month - 1, day).getDay()];
}

/* Os últimos 7 dias: gota cheia nos dias garantidos; hoje tracejado. */
export default function StreakWeek({ week, today }: { week: StreakDay[]; today: string }) {
  return (
    <View className="flex-row gap-1.5">
      {week.map((day) => {
        const isToday = day.date === today;

        return (
          <View key={day.date} className="flex-1 items-center gap-1" accessible accessibilityLabel={`${isToday ? "Hoje" : day.date}: ${day.met ? "garantido" : "sem a meta"}`}>
            <View
              className={`aspect-square w-full items-center justify-center ${day.met ? "bg-interaction/20" : "bg-contrast/5"}`}
              style={isToday ? { borderWidth: 1.5, borderStyle: "dashed", borderColor: `${palette.contrast}80` } : undefined}
            >
              <DropIcon size={13} color={day.met ? palette.interaction : `${palette.contrast}40`} filled={day.met} />
            </View>
            <Text className={`font-sans text-[11px] ${isToday ? "text-contrast" : "text-contrast/55"}`}>{isToday ? "Hoje" : weekdayOf(day.date)}</Text>
          </View>
        );
      })}
    </View>
  );
}
