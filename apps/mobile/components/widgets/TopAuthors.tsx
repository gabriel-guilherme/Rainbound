import { Text, View } from "react-native";

import type { loadTopAuthorsData } from "@rainbound/core/widgets/authors";

import { useWidgetData } from "@/lib/widgets/data";

import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/*
 * "Autores mais lidos": quantos livros lidos de cada autor (um livro com
 * dois autores conta para os dois), com uma barra proporcional ao
 * primeiro. Grafias com e sem acento contam juntas. Igual nas duas
 * versões no celular (uma coluna).
 */
export default function TopAuthors({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadTopAuthorsData>("authors", variant, look);
  const top = query.data?.top ?? [];
  const max = top[0]?.count ?? 1;

  return (
    <WidgetCard title="Autores mais lidos">
      {!query.data ? (
        <WidgetState query={query} />
      ) : top.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro lido ainda.</Text>
      ) : (
        <View className="gap-3">
          {top.map((author, index) => (
            <View key={author.name} accessible accessibilityLabel={`${index + 1}º: ${author.name}, ${author.count} ${author.count === 1 ? "lido" : "lidos"}`} className="gap-1.5">
              <View className="flex-row items-baseline justify-between gap-3">
                <View className="min-w-0 shrink flex-row items-baseline gap-2">
                  <Text className="w-5 font-display text-xl text-contrast/40">{index + 1}</Text>
                  <Text numberOfLines={1} className="shrink font-sans text-sm text-contrast">
                    {author.name}
                  </Text>
                </View>
                <Text className="font-sans text-xs text-contrast/60">
                  {author.count} {author.count === 1 ? "lido" : "lidos"}
                </Text>
              </View>

              <View className="ml-7 h-1.5 bg-darkest/50">
                <View className="h-full bg-interaction" style={{ width: `${(author.count / max) * 100}%` }} />
              </View>
            </View>
          ))}
        </View>
      )}
    </WidgetCard>
  );
}
