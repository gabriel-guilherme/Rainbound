import { ScrollView, Text, View } from "react-native";

import { formatCreators } from "@rainbound/core/books/creators";
import { typeLabel } from "@rainbound/core/books/labels";

import type { SeriesShelfItem } from "@/lib/library/types";
import palette from "@/theme/palette";

import BookSpine from "@/components/books/BookSpine";
import Plank from "@/components/books/Plank";

const SPINE_LIMIT = 30;

/* Uma série na aba Séries (como no site): o progresso e as lombadas dos volumes. */
export default function SeriesCard({ series }: { series: SeriesShelfItem }) {
  const base = series.totalVolumes ?? series.volumes.length;
  const read = base ? (series.read / base) * 100 : 0;
  const reading = base ? (series.reading / base) * 100 : 0;

  return (
    <View className="gap-3 bg-primary px-4 py-4">
      <View className="gap-1.5">
        <Text className="font-sans text-[11px] uppercase tracking-widest text-contrast/70">{typeLabel[series.type]}</Text>
        <Text className="font-display text-[28px] uppercase leading-none text-contrast">{series.name}</Text>
        <Text className="font-sans text-sm text-contrast/75">{formatCreators(series.creator) || "Autor desconhecido"}</Text>
        <Text className="font-sans text-sm text-contrast">
          <Text className="font-sans-bold">{series.read}</Text> de {base} lidos
          {!series.totalVolumes ? <Text className="text-contrast/70"> · em andamento</Text> : null}
        </Text>
        <View className="h-1.5 flex-row bg-darkest">
          <View style={{ width: `${read}%`, backgroundColor: palette["status-read"] }} />
          <View style={{ width: `${reading}%`, backgroundColor: palette["status-reading"] }} />
        </View>
      </View>

      <Plank variant="card">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-end gap-[3px] pt-6" pointerEvents="none">
          {series.volumes.slice(0, SPINE_LIMIT).map((book) => (
            <BookSpine key={book.id} book={book} />
          ))}
        </ScrollView>
      </Plank>
    </View>
  );
}
