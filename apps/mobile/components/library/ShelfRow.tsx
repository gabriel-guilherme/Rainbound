import { FlatList, View } from "react-native";

import type { LibraryView } from "@rainbound/core/books/library";
import type { SpineBook } from "@rainbound/core/books/spine";

import type { BookSelection } from "@/lib/library/selection";

import BookSpine from "@/components/books/BookSpine";
import CoverCard from "./CoverCard";
import Plank from "@/components/books/Plank";

const ROW_HEIGHT = 196;
const COVER_WIDTH = 96;

/*
 * Uma prateleira em Todas: uma tábua só, que rola de lado (o nome, acima,
 * abre a prateleira inteira). Lombadas na tábua ou capas lado a lado.
 */
export default function ShelfRow({
  books,
  view,
  selection,
  selectedId,
  onOpen,
}: {
  books: SpineBook[];
  view: LibraryView;
  selection: BookSelection;
  selectedId: number | null;
  onOpen: (book: SpineBook) => void;
}) {
  const press = (book: SpineBook) => (selection.active ? selection.toggle(book.id) : onOpen(book));

  if (view === "covers") {
    return (
      <FlatList
        horizontal
        data={books}
        keyExtractor={(book) => String(book.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3 px-4"
        renderItem={({ item }) => (
          <CoverCard
            book={item}
            width={COVER_WIDTH}
            marked={selection.ids.has(item.id)}
            onPress={() => press(item)}
            onLongPress={() => selection.start(item.id)}
          />
        )}
      />
    );
  }

  return (
    <Plank height={ROW_HEIGHT}>
      <FlatList
        horizontal
        data={books}
        keyExtractor={(book) => String(book.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="items-end px-4 pt-8"
        ItemSeparatorComponent={() => <View className="w-[3px]" />}
        renderItem={({ item, index }) => (
          <BookSpine
            book={item}
            index={index}
            raised={item.id === selectedId}
            marked={selection.ids.has(item.id)}
            onPress={() => press(item)}
            onLongPress={() => selection.start(item.id)}
          />
        )}
      />
    </Plank>
  );
}
