import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import { formatVolumeNumber } from "@rainbound/core/series/rules";
import type { loadSeriesData } from "@rainbound/core/widgets/series";

import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import SpineGroups from "./parts/SpineGroups";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/* Lombadas por série na versão lombada (as primeiras em ordem). */
const SPINES_PER_SERIES = 16;

type SeriesItem = WidgetData<typeof loadSeriesData>["series"][number];

const progressLabel = (item: SeriesItem) => `${item.read} de ${item.total}${item.totalKnown ? "" : "+"} lidos`;

/*
 * "Séries em andamento": séries com algum volume por ler, da mexida mais
 * recente para a mais antiga.
 * - cover: capa do próximo volume, nome, "5 de 12 lidos" e a barra (em
 *   fileira na larga, em lista na lado a lado);
 * - spine: as lombadas de cada série num pedaço de prateleira.
 * Tocar na capa abre o próximo volume.
 */
export default function SeriesWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadSeriesData>("series", variant, look);

  return (
    <WidgetCard title="Séries em andamento" action={{ label: "Ver todas", onPress: () => router.push("/estante") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.series.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma série em andamento.</Text>
      ) : look === "spine" ? (
        <SpineGroups
          layout={variant === "wide" ? "row" : "stack"}
          groups={query.data.series.map((item) => ({
            key: String(item.id),
            label: item.name,
            detail: progressLabel(item),
            books: item.volumes.slice(0, SPINES_PER_SERIES),
          }))}
        />
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {query.data.series.map((item) => (
            <View key={item.id} className="w-64">
              <SeriesCard item={item} />
            </View>
          ))}
        </ScrollView>
      ) : (
        <View className="gap-2">
          {query.data.series.map((item) => (
            <SeriesCard key={item.id} item={item} />
          ))}
        </View>
      )}
    </WidgetCard>
  );
}

function SeriesCard({ item }: { item: SeriesItem }) {
  const percent = item.total ? Math.round((item.read / item.total) * 100) : 0;
  const book = item.next ?? item.volumes[0];
  const next = item.next?.volumeNumber != null ? ` · próximo: vol. ${formatVolumeNumber(item.next.volumeNumber)}` : "";

  const content = (
    <>
      <Cover uri={book?.coverUrl ?? null} width={44} />
      <View className="min-w-0 flex-1 gap-0.5">
        <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
          {item.name}
        </Text>
        <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
          {progressLabel(item)}
          {next}
        </Text>
        <View className="mt-1.5 h-0.5 bg-contrast/15">
          <View className="h-full bg-status-read" style={{ width: `${percent}%` }} />
        </View>
      </View>
    </>
  );

  return book ? (
    <BookPress book={book} label={`${item.name}, ${progressLabel(item)}${next}`} className="flex-row items-center gap-3 bg-darkest/40 p-2">
      {content}
    </BookPress>
  ) : (
    <View className="flex-row items-center gap-3 bg-darkest/40 p-2">{content}</View>
  );
}
