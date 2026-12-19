import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";

import { shelfTitleColor } from "@rainbound/core/shelves/rules";
import type { loadShelvesData } from "@rainbound/core/widgets/shelves";

import { resolveColor } from "@/lib/colors";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import SpineGroups from "./parts/SpineGroups";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const COVERS_PER_SHELF = 4;

type ShelfItem = WidgetData<typeof loadShelvesData>["shelves"][number];

const countLabel = (count: number) => `${count} ${count === 1 ? "livro" : "livros"}`;

/*
 * "Prateleiras": as prateleiras da pessoa, na ordem dela, com quantos
 * livros cada uma tem e os últimos colocados.
 * - cover: o nome, a faixa na cor da prateleira e algumas capas;
 * - spine: as lombadas de cada prateleira num pedaço de prateleira.
 */
export default function ShelvesWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadShelvesData>("shelves", variant, look);

  return (
    <WidgetCard title="Prateleiras" action={{ label: "Ver estante", onPress: () => router.push("/estante") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.shelves.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma prateleira com livros ainda. Crie uma na estante.</Text>
      ) : look === "spine" ? (
        <SpineGroups
          layout={variant === "wide" ? "row" : "stack"}
          groups={query.data.shelves.map((shelf) => ({
            key: String(shelf.id),
            label: shelf.name,
            detail: countLabel(shelf.count),
            color: resolveColor(shelfTitleColor(shelf.color)),
            books: shelf.books,
          }))}
        />
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {query.data.shelves.map((shelf) => (
            <ShelfCard key={shelf.id} shelf={shelf} wide />
          ))}
        </ScrollView>
      ) : (
        <View className="gap-2">
          {query.data.shelves.map((shelf) => (
            <ShelfCard key={shelf.id} shelf={shelf} />
          ))}
        </View>
      )}
    </WidgetCard>
  );
}

function ShelfCard({ shelf, wide = false }: { shelf: ShelfItem; wide?: boolean }) {
  return (
    <View className={`gap-2.5 border-l-4 bg-darkest/40 p-3 ${wide ? "w-60" : ""}`} style={{ borderColor: resolveColor(shelf.color) }}>
      <View className="flex-row items-baseline justify-between gap-3">
        <Text numberOfLines={1} className="min-w-0 shrink font-sans-medium text-[15px] text-contrast">
          {shelf.name}
        </Text>
        <Text className="font-sans text-xs text-contrast/60">{countLabel(shelf.count)}</Text>
      </View>

      <View className="flex-row gap-1.5">
        {shelf.books.slice(0, COVERS_PER_SHELF).map((book) => (
          <BookPress key={book.id} book={book}>
            <Cover uri={book.coverUrl} width={wide ? 44 : 40} />
          </BookPress>
        ))}
      </View>
    </View>
  );
}
