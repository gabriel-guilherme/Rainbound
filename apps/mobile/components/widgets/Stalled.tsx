import { router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadStalledData } from "@rainbound/core/widgets/stalled";

import { clampProgress, formatDaysAgo } from "@/lib/widgets/bookItem";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookCardRow from "./parts/BookCardRow";
import BookLinkList from "./parts/BookLinkList";
import BookStack from "./parts/BookStack";
import FeaturedBook from "./parts/FeaturedBook";
import FeaturedHeading from "./parts/FeaturedHeading";
import SpineShelf from "./parts/SpineShelf";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type StalledBook = WidgetData<typeof loadStalledData>["shown"][number];

const detailOf = (book: StalledBook) => `${clampProgress(book)}% · ${formatDaysAgo(book.days)}`;

/*
 * "Parados": livros em "Lendo" sem avançar há mais de 30 dias, do parado
 * há mais tempo para o mais recente. Capas e lombadas esmaecidas, para
 * diferenciar do "Quase lá". As quatro versões do site.
 */
export default function Stalled({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadStalledData>("stalled", variant, look);

  return (
    <WidgetCard title="Parados" action={{ label: "Ver todos", onPress: () => router.push("/estante") }}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.shown.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nada parado. Tudo em dia.</Text>
      ) : (
        CONTENT[look][variant]({ books: query.data.shown })
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: StalledBook[] };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverCard },
  spine: { wide: SpineRow, tall: SpineStack },
};

function Oldest({ book }: { book: StalledBook }) {
  return <FeaturedHeading eyebrow="Parado há mais tempo" title={book.title} subtitle={detailOf(book)} />;
}

function CoverRow({ books }: ContentProps) {
  return (
    <View className="gap-4">
      <BookCardRow muted items={books.map((book) => ({ book, progress: clampProgress(book), detail: detailOf(book) }))} />
      <Oldest book={books[0]} />
    </View>
  );
}

function CoverCard({ books }: ContentProps) {
  const [oldest, ...rest] = books;
  const progress = clampProgress(oldest);

  return (
    <View className="gap-4">
      <FeaturedBook book={oldest} eyebrow={`Parado ${formatDaysAgo(oldest.days)}`} muted>
        <View className="mt-1 gap-1.5">
          <Text className="font-sans text-sm text-contrast">parou em {progress}%</Text>
          <View className="h-0.5 bg-contrast/15">
            <View className="h-full bg-status-want" style={{ width: `${progress}%` }} />
          </View>
        </View>
      </FeaturedBook>

      <BookLinkList label="Também parados" items={rest.slice(0, 3).map((book) => ({ book, meta: formatDaysAgo(book.days) }))} />
    </View>
  );
}

function SpineRow({ books }: ContentProps) {
  return (
    <View className="gap-4">
      <SpineShelf muted label="Livros parados" items={books.map((book) => ({ book, caption: `${book.days} d` }))} />
      <Oldest book={books[0]} />
    </View>
  );
}

function SpineStack({ books }: ContentProps) {
  return <BookStack muted items={books.map((book) => ({ book, progress: clampProgress(book), detail: formatDaysAgo(book.days) }))} />;
}
