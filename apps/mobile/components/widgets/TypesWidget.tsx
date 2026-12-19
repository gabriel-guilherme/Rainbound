import { Text, View } from "react-native";

import { typePluralLabel } from "@rainbound/core/books/labels";
import type { loadTypesData } from "@rainbound/core/widgets/contentTypes";

import { useWidgetData } from "@/lib/widgets/data";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/*
 * "Estante por tipo": quantos livros, quadrinhos, mangás e webtoons, com a
 * parte já lida na barra.
 * - wide: quadros, dois por linha no celular;
 * - tall: uma linha por tipo.
 */
export default function TypesWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadTypesData>("types", variant, look);
  const wide = variant === "wide";

  return (
    <WidgetCard title="Estante por tipo">
      {!query.data ? (
        <WidgetState query={query} />
      ) : (
        <View className={wide ? "flex-row flex-wrap gap-2" : "gap-3"}>
          {query.data.stats.map((stat) => {
            const percent = stat.total ? Math.round((stat.read / stat.total) * 100) : 0;
            const read = `${stat.read} ${stat.read === 1 ? "lido" : "lidos"}`;

            return (
              <View
                key={stat.type}
                accessible
                accessibilityLabel={`${typePluralLabel[stat.type]}: ${stat.total}, ${read}`}
                className={wide ? "gap-1.5 bg-darkest/40 px-3 py-3" : "gap-1.5"}
                style={wide ? { width: "48.5%" } : undefined}
              >
                {wide ? (
                  <>
                    <Text className="font-display text-4xl text-contrast">{stat.total}</Text>
                    <Text className="font-sans text-sm text-contrast/75">{typePluralLabel[stat.type]}</Text>
                  </>
                ) : (
                  <View className="flex-row items-baseline justify-between gap-3">
                    <Text className="font-sans text-sm text-contrast/75">{typePluralLabel[stat.type]}</Text>
                    <Text className="font-display text-2xl text-contrast">{stat.total}</Text>
                  </View>
                )}

                <View className="h-1.5 bg-darkest/60">
                  <View className="h-full bg-status-read" style={{ width: `${percent}%` }} />
                </View>
                <Text className="font-sans text-xs text-contrast/60">{read}</Text>
              </View>
            );
          })}
        </View>
      )}
    </WidgetCard>
  );
}
