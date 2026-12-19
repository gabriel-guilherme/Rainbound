import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadFavoritesData } from "@rainbound/core/widgets/favorites";

import { creatorsLabel } from "@/lib/widgets/bookItem";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import BookStack from "./parts/BookStack";
import Cover from "@/components/books/Cover";
import SpineShelf from "./parts/SpineShelf";
import Stars from "./parts/Stars";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type RatedBook = WidgetData<typeof loadFavoritesData>["favorites"][number];

/*
 * "Favoritos": os livros com as notas mais altas e, embaixo, como as
 * estrelas se dividem. Capas com as estrelas (fileira na larga, lista na
 * lado a lado) ou lombadas com a nota (prateleira ou pilha deitada).
 */
export default function Favorites({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadFavoritesData>("favorites", variant, look);

  return (
    <WidgetCard title="Favoritos">
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.favorites.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro avaliado ainda.</Text>
      ) : (
        <>
          {CONTENT[look][variant]({ books: query.data.favorites })}
          <StarCounts counts={query.data.counts} />
        </>
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: RatedBook[] };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverList },
  spine: { wide: SpineRow, tall: SpineStack },
};

function CoverRow({ books }: ContentProps) {
  return (
    <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">
      {books.map((book) => (
        <BookPress key={book.id} book={book} label={`${book.title}, ${book.rating} estrelas`} className="w-24 gap-1">
          <Cover uri={book.coverUrl} width={96} />
          <Text numberOfLines={1} className="mt-1 font-sans-medium text-sm text-contrast">
            {book.title}
          </Text>
          <Stars value={book.rating} />
        </BookPress>
      ))}
    </ScrollView>
  );
}

function CoverList({ books }: ContentProps) {
  return (
    <View>
      {books.map((book, index) => (
        <BookPress
          key={book.id}
          book={book}
          label={`${book.title}, ${book.rating} estrelas`}
          className={`flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-contrast/10" : ""}`}
        >
          <Cover uri={book.coverUrl} width={36} />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
              {book.title}
            </Text>
            <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
              {creatorsLabel(book.creator)}
            </Text>
          </View>
          <Stars value={book.rating} />
        </BookPress>
      ))}
    </View>
  );
}

function SpineRow({ books }: ContentProps) {
  return <SpineShelf label="Livros com as notas mais altas" items={books.map((book) => ({ book, caption: `★ ${book.rating}` }))} />;
}

function SpineStack({ books }: ContentProps) {
  return <BookStack items={books.map((book) => ({ book, detail: "★".repeat(book.rating) }))} />;
}

/* Quantos livros com cada nota: uma barrinha por estrela, de 5 a 1. */
function StarCounts({ counts }: { counts: { stars: number; count: number }[] }) {
  const max = Math.max(1, ...counts.map((item) => item.count));

  return (
    <View accessibilityLabel="Livros por nota" className="flex-row items-end gap-2 border-t border-contrast/10 pt-3">
      {counts.map((item) => (
        <View key={item.stars} accessible accessibilityLabel={`${item.stars} estrelas: ${item.count}`} className="flex-1 gap-1">
          <View className="h-8 justify-end bg-darkest/40">
            <View className="w-full bg-danger/70" style={{ height: `${(item.count / max) * 100}%` }} />
          </View>
          <Text className="text-center font-sans text-[11px] text-contrast/60">{item.stars}★</Text>
          <Text className="text-center font-sans text-xs text-contrast">{item.count}</Text>
        </View>
      ))}
    </View>
  );
}
