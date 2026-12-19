import { useState, type ReactElement } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import type { BookSelection } from "@/lib/library/selection";
import palette from "@/theme/palette";

import CoverCard from "./CoverCard";

const COLUMNS = 3;
const SIDE = 16;
const GAP = 10;

/*
 * Grade de capas com rolagem infinita: chegando perto do fim, pede a
 * próxima página (`onEndReached`). `header` rola junto, acima da grade.
 */
export default function CoverGrid({
  books,
  selection,
  onOpen,
  onEndReached,
  loadingMore,
  header,
}: {
  books: SpineBook[];
  selection: BookSelection;
  onOpen: (book: SpineBook) => void;
  onEndReached: () => void;
  loadingMore: boolean;
  header: ReactElement;
}) {
  const [width, setWidth] = useState(0);
  const cardWidth = width > 0 ? Math.floor((width - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS) : 0;

  return (
    <FlatList
      data={cardWidth > 0 ? books : []}
      key={COLUMNS}
      numColumns={COLUMNS}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      keyExtractor={(book) => String(book.id)}
      ListHeaderComponent={header}
      ListFooterComponent={loadingMore ? <ActivityIndicator color={palette.contrast} className="py-6" /> : <View className="h-10" />}
      columnWrapperStyle={{ gap: GAP, paddingHorizontal: SIDE }}
      contentContainerStyle={{ gap: 18 }}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.6}
      renderItem={({ item }) => (
        <CoverCard
          book={item}
          width={cardWidth}
          marked={selection.ids.has(item.id)}
          onPress={() => (selection.active ? selection.toggle(item.id) : onOpen(item))}
          onLongPress={() => selection.start(item.id)}
        />
      )}
    />
  );
}
