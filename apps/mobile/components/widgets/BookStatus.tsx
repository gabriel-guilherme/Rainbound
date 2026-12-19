import { router } from "expo-router";
import { Text, View } from "react-native";

import { statusLabel } from "@rainbound/core/books/labels";
import type { loadBookStatusData } from "@rainbound/core/widgets/status";

import { statusColors } from "@/lib/status";
import { useWidgetData } from "@/lib/widgets/data";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/*
 * Livros por status (o do site).
 * - wide: uma barra dividida na largura toda e os números embaixo;
 * - tall: uma linha por status, com barra proporcional ao maior.
 */
export default function BookStatus({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadBookStatusData>("status", variant, look);
  const goToShelf = { label: "Ver todos", onPress: () => router.push("/estante") };

  if (!query.data) {
    return (
      <WidgetCard title={variant === "tall" ? "Na estante" : undefined} label="Livros por status">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { total, stats } = query.data;

  if (variant === "tall") {
    const max = Math.max(1, ...stats.map((stat) => stat.count));

    return (
      <WidgetCard title="Na estante" action={goToShelf}>
        <Text className="-mt-2 font-sans text-sm text-contrast/60">
          {total} {total === 1 ? "livro" : "livros"}
        </Text>

        <View className="gap-3">
          {stats.map((stat) => (
            <View key={stat.status} accessible accessibilityLabel={`${statusLabel[stat.status]}: ${stat.count}`} className="gap-1.5">
              <View className="flex-row items-baseline justify-between gap-3">
                <View className="flex-row items-center gap-1.5">
                  <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColors[stat.status] }} />
                  <Text className="font-sans text-sm text-contrast/75">{statusLabel[stat.status]}</Text>
                </View>
                <Text className="font-display text-2xl text-contrast">{stat.count}</Text>
              </View>

              <View className="h-2 bg-darkest/50">
                <View className="h-full" style={{ width: `${(stat.count / max) * 100}%`, backgroundColor: statusColors[stat.status] }} />
              </View>
            </View>
          ))}
        </View>
      </WidgetCard>
    );
  }

  const filled = stats.filter((stat) => stat.count > 0);

  return (
    <WidgetCard label="Livros por status" action={goToShelf}>
      {total > 0 ? (
        <View importantForAccessibility="no-hide-descendants" className="h-9 flex-row">
          {filled.map((stat) => (
            <View
              key={stat.status}
              className="min-w-0 items-center justify-center overflow-hidden"
              style={{ flexGrow: stat.count, flexBasis: 0, backgroundColor: statusColors[stat.status] }}
            >
              <Text numberOfLines={1} className="font-sans-bold text-[13px] text-on-status">
                {stat.count}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <View className="h-9 border border-dashed border-contrast/20" />
      )}

      <View className="flex-row flex-wrap gap-x-6 gap-y-2">
        <View accessible className="flex-row items-baseline gap-1.5">
          <Text className="font-display text-[28px] text-contrast">{total}</Text>
          <Text className="font-sans text-xs text-contrast/60">na estante</Text>
        </View>

        {stats.map((stat) => (
          <View key={stat.status} accessible className="flex-row items-baseline gap-1.5">
            <Text className="font-display text-[28px] text-contrast">{stat.count}</Text>
            <View className="flex-row items-center gap-1">
              <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColors[stat.status] }} />
              <Text className="font-sans text-xs text-contrast/60">{statusLabel[stat.status]}</Text>
            </View>
          </View>
        ))}
      </View>
    </WidgetCard>
  );
}
