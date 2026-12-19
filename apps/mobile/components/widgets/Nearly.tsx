import { router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadNearlyData } from "@rainbound/core/widgets/nearly";

import { clampProgress, remainingLabel } from "@/lib/widgets/bookItem";
import { useWidgetData } from "@/lib/widgets/data";

import BookCardRow from "./parts/BookCardRow";
import BookLinkList from "./parts/BookLinkList";
import BookStack from "./parts/BookStack";
import FeaturedBook from "./parts/FeaturedBook";
import FeaturedHeading from "./parts/FeaturedHeading";
import SpineShelf from "./parts/SpineShelf";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const EYEBROW = "Mais perto do fim";

/*
 * "Quase lá": livros em leitura acima de 70%, do mais perto do fim para o
 * mais longe. As quatro versões do site: cartões com capa (larga) ou
 * destaque com capa (lado a lado); prateleira de lombadas (larga) ou pilha
 * deitada (lado a lado).
 */
export default function Nearly({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadNearlyData>("nearly", variant, look);

  return (
    <WidgetCard title="Quase lá" action={{ label: "Ver todos", onPress: () => router.push("/estante") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.nearly.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro em leitura passou de 70% ainda.</Text>
      ) : (
        CONTENT[look][variant]({ books: query.data.nearly })
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: SpineBook[] };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverCard },
  spine: { wide: SpineRow, tall: SpineStack },
};

function CoverRow({ books }: ContentProps) {
  return (
    <BookCardRow items={books.map((book) => ({ book, progress: clampProgress(book), detail: `${clampProgress(book)}% · ${remainingLabel(book)}` }))} />
  );
}

function CoverCard({ books }: ContentProps) {
  const [first, ...rest] = books;

  return (
    <View className="gap-4">
      <FeaturedBook book={first} eyebrow={EYEBROW}>
        <View className="mt-1 gap-1.5">
          <Text className="font-sans text-sm text-contrast">{remainingLabel(first)}</Text>
          <View className="h-0.5 bg-contrast/15">
            <View className="h-full bg-danger" style={{ width: `${clampProgress(first)}%` }} />
          </View>
        </View>
      </FeaturedBook>

      <BookLinkList label="Depois" items={rest.slice(0, 3).map((book) => ({ book, meta: `${clampProgress(book)}%` }))} />
    </View>
  );
}

function SpineRow({ books }: ContentProps) {
  return (
    <View className="gap-4">
      <SpineShelf label="Livros quase no fim" items={books.map((book) => ({ book, caption: `${clampProgress(book)}%` }))} />
      <FeaturedHeading eyebrow={EYEBROW} title={books[0].title} subtitle={remainingLabel(books[0])} />
    </View>
  );
}

function SpineStack({ books }: ContentProps) {
  return <BookStack items={books.map((book) => ({ book, progress: clampProgress(book), detail: remainingLabel(book) }))} />;
}
