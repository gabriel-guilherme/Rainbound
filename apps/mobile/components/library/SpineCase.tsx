import { useMemo, useState, type ReactElement } from "react";
import { FlatList, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import type { BookSelection } from "@/lib/library/selection";

import BookSpine, { spineWidth } from "@/components/books/BookSpine";
import Plank from "@/components/books/Plank";

const GAP = 3;
const SIDE = 16;
const ROW_HEIGHT = 196;

/* Fileiras cheias: as lombadas, na ordem, até a próxima não caber na largura. */
function packRows(books: SpineBook[], width: number) {
  const rows: SpineBook[][] = [];
  let row: SpineBook[] = [];
  let used = 0;

  for (const book of books) {
    const w = spineWidth(book) + (book.status === "ABANDONED" ? 24 : 0);

    if (row.length > 0 && used + GAP + w > width) {
      rows.push(row);
      row = [];
      used = 0;
    }

    used += (row.length > 0 ? GAP : 0) + w;
    row.push(book);
  }

  if (row.length > 0) rows.push(row);

  return rows;
}

/*
 * A estante cheia (prateleira aberta, aba de tipo ou tudo junto): as
 * lombadas em fileiras cheias, uma tábua por fileira, com rolagem
 * infinita. A lista vem inteira (leve) e só as fileiras na tela são
 * desenhadas (FlatList). `header`: o que rola junto, acima das fileiras.
 */
export default function SpineCase({
  books,
  selection,
  selectedId,
  onOpen,
  header,
  footer,
}: {
  books: SpineBook[];
  selection: BookSelection;
  selectedId: number | null;
  onOpen: (book: SpineBook) => void;
  header: ReactElement;
  footer?: ReactElement;
}) {
  const [width, setWidth] = useState(0);
  const rows = useMemo(() => (width > 0 ? packRows(books, width - SIDE * 2) : []), [books, width]);

  return (
    <FlatList
      data={rows}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      keyExtractor={(row) => row.map((book) => book.id).join("-")}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      contentContainerClassName="gap-8 pb-10"
      initialNumToRender={4}
      windowSize={7}
      renderItem={({ item }) => (
        <Plank height={ROW_HEIGHT}>
          <View className="flex-row items-end px-4 pt-8" style={{ gap: GAP }}>
            {item.map((book, index) => (
              <BookSpine
                key={book.id}
                book={book}
                index={index}
                raised={book.id === selectedId}
                marked={selection.ids.has(book.id)}
                onPress={() => (selection.active ? selection.toggle(book.id) : onOpen(book))}
                onLongPress={() => selection.start(book.id)}
              />
            ))}
          </View>
        </Plank>
      )}
    />
  );
}
