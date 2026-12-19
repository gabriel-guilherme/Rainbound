import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

import { typeLabel } from "@rainbound/core/books/labels";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadRecentlyAddedData } from "@rainbound/core/widgets/recent";

import { creatorsLabel } from "@/lib/widgets/bookItem";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import BookStack from "./parts/BookStack";
import Cover from "@/components/books/Cover";
import SpineShelf from "./parts/SpineShelf";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type RecentBook = WidgetData<typeof loadRecentlyAddedData>["recentlyAdded"][number];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
/* Curto, para caber em cima da lombada ("12/11"). */
const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

const addedOn = (book: RecentBook) => dateFormatter.format(new Date(book.createdAt));

/*
 * "Chegaram": últimos livros adicionados. As quatro versões do site:
 * - cover: fileira de capas com título e data (larga) ou lista com capa
 *   pequena, autor, tipo e data (lado a lado);
 * - spine: prateleira de lombadas com a data em cima (larga) ou pilha
 *   deitada com a data ao lado (lado a lado).
 */
export default function RecentlyAdded({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadRecentlyAddedData>("recent", variant, look);

  return (
    <WidgetCard title="Chegaram">
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.recentlyAdded.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro adicionado ainda.</Text>
      ) : (
        CONTENT[look][variant]({ books: query.data.recentlyAdded })
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: RecentBook[] };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverList },
  spine: { wide: SpineRow, tall: SpineStack },
};

function CoverRow({ books }: ContentProps) {
  return (
    <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">
      {books.map((book) => (
        <BookPress key={book.id} book={book} label={`${book.title}, chegou em ${addedOn(book)}`} className="w-24 gap-1">
          <Cover uri={book.coverUrl} width={96} />
          <Text numberOfLines={1} className="mt-1 font-sans-medium text-sm text-contrast">
            {book.title}
          </Text>
          <Text className="font-sans text-xs text-contrast/55">{addedOn(book)}</Text>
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
          label={`${book.title}, chegou em ${addedOn(book)}`}
          className={`flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-contrast/10" : ""}`}
        >
          <Cover uri={book.coverUrl} width={36} />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
              {book.title}
            </Text>
            <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
              {creatorsLabel(book.creator)} · {typeLabel[book.type]}
            </Text>
          </View>
          <Text className="font-sans text-xs text-contrast/55">{addedOn(book)}</Text>
        </BookPress>
      ))}
    </View>
  );
}

function SpineRow({ books }: ContentProps) {
  return (
    <SpineShelf
      label="Últimos livros adicionados"
      items={books.map((book) => ({ book, caption: shortDateFormatter.format(new Date(book.createdAt)) }))}
    />
  );
}

function SpineStack({ books }: ContentProps) {
  return <BookStack items={books.map((book) => ({ book, detail: addedOn(book) }))} />;
}
