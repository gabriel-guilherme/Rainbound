import { router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadReadingData } from "@rainbound/core/widgets/reading";

import { clampProgress, progressLabel } from "@/lib/widgets/bookItem";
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

const EYEBROW = "Continue de onde parou";

/*
 * "Lendo agora": livros em andamento, do mexido por último para o mais
 * antigo. As quatro versões do site:
 * - cover: cartões com capa (larga) ou o último em destaque com capa
 *   grande e os outros em lista (lado a lado);
 * - spine: prateleira de lombadas com o último em destaque (larga) ou
 *   pilha de livros deitados (lado a lado).
 */
export default function Reading({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadReadingData>("reading", variant, look);

  return (
    <WidgetCard title="Lendo agora" action={{ label: "Ver todos", onPress: () => router.push("/estante") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.currentlyReading.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro em andamento.</Text>
      ) : (
        CONTENT[look][variant]({ books: query.data.currentlyReading })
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
    <BookCardRow items={books.map((book) => ({ book, progress: clampProgress(book), detail: progressLabel(book, "lido") }))} />
  );
}

function CoverCard({ books }: ContentProps) {
  const [last, ...rest] = books;
  const progress = clampProgress(last);

  return (
    <View className="gap-4">
      <FeaturedBook book={last} eyebrow={EYEBROW}>
        <View className="mt-1 gap-1.5">
          <Text className="font-sans text-sm text-contrast">{progressLabel(last, "lido")}</Text>
          <View className="h-0.5 bg-contrast/15">
            <View className="h-full bg-danger" style={{ width: `${progress}%` }} />
          </View>
        </View>
      </FeaturedBook>

      <BookLinkList label="Também lendo" items={rest.slice(0, 3).map((book) => ({ book, meta: `${clampProgress(book)}%` }))} />
    </View>
  );
}

function SpineRow({ books }: ContentProps) {
  const [last] = books;

  return (
    <View className="gap-4">
      <SpineShelf label="Livros em andamento" items={books.map((book) => ({ book, caption: `${clampProgress(book)}%` }))} />
      <FeaturedHeading eyebrow={EYEBROW} title={last.title} subtitle={`${clampProgress(last)}% lido`} />
    </View>
  );
}

function SpineStack({ books }: ContentProps) {
  return <BookStack items={books.map((book) => ({ book, progress: clampProgress(book), detail: progressLabel(book) }))} />;
}
