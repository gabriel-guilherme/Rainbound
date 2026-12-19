import { router } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { getLastName } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadQueueData } from "@rainbound/core/widgets/queue";

import { creatorsLabel } from "@/lib/widgets/bookItem";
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

type QueueBook = WidgetData<typeof loadQueueData>["queue"][number];

const EYEBROW = "Que tal este?";

/* Sugestão do dia: muda uma vez por dia, não a cada vez que o Início recarrega (como no site). */
function pickOfTheDay<T>(items: T[]) {
  const day = Math.floor(Date.now() / (24 * 60 * 60 * 1000));

  return items[day % items.length];
}

/*
 * "Fila": livros em "Quero ler", do mais antigo na fila para o mais novo,
 * com uma sugestão do dia. As quatro versões do site:
 * - cover: cartões com capa e a sugestão embaixo (larga) ou a sugestão com
 *   capa e descrição e os próximos (lado a lado);
 * - spine: prateleira de lombadas e a sugestão (larga) ou a sugestão em
 *   cima de uma pilha deitada dos próximos (lado a lado).
 */
export default function Queue({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadQueueData>("queue", variant, look);
  const total = query.data?.total;

  return (
    <WidgetCard
      title="Fila"
      action={{ label: total ? `Ver todos (${total})` : "Ver todos", onPress: () => router.push("/estante") }}
    >
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.queue.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhum livro em “Quero ler”.</Text>
      ) : (
        CONTENT[look][variant]({ books: query.data.queue, suggestion: pickOfTheDay(query.data.queue) })
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: QueueBook[]; suggestion: QueueBook };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: QueueCoverRow, tall: QueueCard },
  spine: { wide: QueueShelf, tall: QueueStack },
};

function Suggestion({ suggestion }: { suggestion: QueueBook }) {
  return <FeaturedHeading eyebrow={EYEBROW} title={suggestion.title} subtitle={creatorsLabel(suggestion.creator)} />;
}

function QueueCoverRow({ books, suggestion }: ContentProps) {
  return (
    <View className="gap-4">
      <BookCardRow items={books.map((book) => ({ book, detail: creatorsLabel(book.creator) }))} />
      <Suggestion suggestion={suggestion} />
    </View>
  );
}

function QueueShelf({ books, suggestion }: ContentProps) {
  return (
    <View className="gap-4">
      <SpineShelf label="Livros na fila" items={books.map((book) => ({ book }))} />
      <Suggestion suggestion={suggestion} />
    </View>
  );
}

function QueueStack({ books, suggestion }: ContentProps) {
  const next = books.filter((book) => book.id !== suggestion.id).slice(0, 5);

  return (
    <View className="gap-4">
      <Suggestion suggestion={suggestion} />

      {next.length > 0 && (
        <View>
          <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/55">Depois</Text>
          <BookStack items={next.map((book) => ({ book, detail: getLastName(book.creator) }))} />
        </View>
      )}
    </View>
  );
}

function QueueCard({ books, suggestion }: ContentProps) {
  const next = books.filter((book) => book.id !== suggestion.id).slice(0, 4);

  return (
    <View className="gap-4">
      <FeaturedBook book={suggestion} eyebrow={EYEBROW}>
        {suggestion.description && (
          <Text numberOfLines={3} className="font-reading-italic text-sm leading-5 text-contrast/70">
            {suggestion.description}
          </Text>
        )}
      </FeaturedBook>

      <BookLinkList label="Depois" items={next.map((book) => ({ book, meta: getLastName(book.creator) }))} />
    </View>
  );
}
