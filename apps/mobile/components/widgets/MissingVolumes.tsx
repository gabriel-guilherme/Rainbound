import { ScrollView, Text, View } from "react-native";

import { getSpineLook } from "@rainbound/core/books/spine";
import { formatVolumeRanges } from "@rainbound/core/series/rules";
import type { loadMissingVolumesData } from "@rainbound/core/widgets/missing";

import BookSpine from "@/components/books/BookSpine";
import Plank from "@/components/books/Plank";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import Cover from "@/components/books/Cover";
import { useWidget } from "./widgetContext";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/* Posições mostradas por série na versão lombada (volumes e buracos). */
const SLOTS_PER_SERIES = 40;
const SCALE = 0.5;

type MissingItem = WidgetData<typeof loadMissingVolumesData>["series"][number];

const missingLabel = (item: MissingItem) => `${item.missing.length === 1 ? "falta" : "faltam"} ${formatVolumeRanges(item.missing)}`;

/*
 * "Volumes que faltam": as séries com buracos até o total (ou até o maior
 * volume que a pessoa tem), como uma lista de compras: "faltam 14–16, 22".
 * Capa e a lista (`look` cover) ou as lombadas com os buracos tracejados.
 */
export default function MissingVolumes({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadMissingVolumesData>("missing", variant, look);

  return (
    <WidgetCard title="Volumes que faltam">
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.series.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum volume faltando nas suas séries.</Text>
      ) : (
        <View className={look === "spine" ? "gap-4" : "gap-2"}>
          {query.data.series.map((item) => (look === "spine" ? <SpineRow key={item.id} item={item} /> : <CoverRow key={item.id} item={item} />))}
        </View>
      )}
    </WidgetCard>
  );
}

function CoverRow({ item }: { item: MissingItem }) {
  return (
    <View accessible className="flex-row items-center gap-3 bg-darkest/40 p-2">
      <Cover uri={item.coverUrl} width={36} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
          {item.name}
        </Text>
        <Text numberOfLines={2} className="font-sans text-xs text-contrast/65">
          {missingLabel(item)}
        </Text>
      </View>
    </View>
  );
}

/* Lombadas em ordem com os buracos tracejados: dá para ver onde a coleção falha. */
function SpineRow({ item }: { item: MissingItem }) {
  const { openBook, openActions } = useWidget();
  const slots = item.slots.slice(0, SLOTS_PER_SERIES);
  const firstBook = slots.find((slot) => slot.kind === "book");
  const gapLook = getSpineLook(`series-${item.id}`, firstBook?.kind === "book" ? firstBook.book.type : "BOOK", null);

  return (
    <View className="min-w-0">
      <Plank variant="card">
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="items-end gap-[3px] pt-3">
          {slots.map((slot, index) =>
            slot.kind === "book" ? (
              <BookSpine key={`book-${slot.book.id}`} book={slot.book} index={index} scale={SCALE} onPress={() => openBook(slot.book)} onLongPress={openActions} />
            ) : (
              <View
                key={`gap-${slot.volume}`}
                accessibilityLabel={`Falta o volume ${slot.volume}`}
                className="items-center justify-end border-2 border-dashed border-contrast/30 pb-1"
                style={{ width: Math.round(gapLook.width * SCALE), height: Math.round(gapLook.height * SCALE) }}
              >
                <Text className="font-sans text-[11px] text-contrast/55">{slot.volume}</Text>
              </View>
            ),
          )}
        </ScrollView>
      </Plank>

      <View className="mt-2">
        <Text numberOfLines={1} className="font-sans-medium text-sm text-contrast">
          {item.name}
        </Text>
        <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
          {missingLabel(item)}
        </Text>
      </View>
    </View>
  );
}
