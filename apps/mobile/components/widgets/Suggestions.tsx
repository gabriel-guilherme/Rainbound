import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import { formatCreators } from "@rainbound/core/books/creators";
import { typeLabel } from "@rainbound/core/books/labels";
import { itemKey } from "@rainbound/core/works/rules";
import type { loadSuggestionsData } from "@rainbound/core/widgets/suggestions";

import { useWidgetData } from "@/lib/widgets/data";

import Cover from "@/components/books/Cover";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/* Pessoas que leram o mesmo que você e também têm este. */
const sharedLabel = (shared: number) => `${shared} ${shared === 1 ? "leitor" : "leitores"} em comum`;

/*
 * "Para você": o "quem leu também leu" do Explorar a partir dos livros que
 * a pessoa avaliou melhor. As obras são do Explorar (não da estante), então
 * só mostram; abrir a página da obra chega com o Explorar do app.
 * - wide: fileira de capas; tall: lista.
 */
export default function Suggestions({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadSuggestionsData>("suggestions", variant, look);

  return (
    <WidgetCard title="Para você" action={{ label: "Explorar", onPress: () => router.push("/explorar") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.items.length === 0 ? (
        <Text className="font-sans text-sm leading-5 text-contrast/70">
          {!query.data.hasSources
            ? "Avalie com 4 ou 5 estrelas alguns livros ligados ao Explorar para receber sugestões."
            : "Ainda sem sugestões: poucas pessoas leram o mesmo que você."}
        </Text>
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">
          {query.data.items.map((item) => (
            <View key={itemKey(item)} accessible accessibilityLabel={`${item.title}, ${sharedLabel(item.shared)}`} className="w-24 gap-1">
              <Cover uri={item.coverUrl} width={96} />
              <Text numberOfLines={1} className="mt-1 font-sans-medium text-sm text-contrast">
                {item.title}
              </Text>
              <Text numberOfLines={1} className="font-sans text-xs text-contrast/55">
                {sharedLabel(item.shared)}
              </Text>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View>
          {query.data.items.map((item, index) => (
            <View key={itemKey(item)} accessible className={`flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-contrast/10" : ""}`}>
              <Cover uri={item.coverUrl} width={36} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
                  {item.title}
                </Text>
                <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
                  {formatCreators(item.creator) || typeLabel[item.type]} · {sharedLabel(item.shared)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </WidgetCard>
  );
}
