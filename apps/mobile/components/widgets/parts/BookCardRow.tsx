import { ScrollView, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import BookPress from "./BookPress";
import Cover from "@/components/books/Cover";

export type BookCardRowItem = {
  book: SpineBook;
  /* Linha embaixo do título. */
  detail: string;
  /* 0 a 100; sem valor, o cartão fica sem barra (ex.: fila). */
  progress?: number;
};

/*
 * Fileira de cartões com capa pequena, título e barra de progresso, que
 * rola de lado (versão capa larga dos widgets de livros).
 */
export default function BookCardRow({ items, muted = false }: { items: BookCardRowItem[]; muted?: boolean }) {
  return (
    <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
      {items.map(({ book, detail, progress }) => (
        <BookPress key={book.id} book={book} label={`${book.title}, ${detail}`} className="w-60 flex-row items-center gap-3 bg-darkest/40 p-2">
          <Cover uri={book.coverUrl} width={44} muted={muted} />

          <View className="min-w-0 flex-1 gap-0.5">
            <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
              {book.title}
            </Text>
            <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
              {detail}
            </Text>
            {progress !== undefined && (
              <View className="mt-1.5 h-0.5 bg-contrast/15">
                <View className={`h-full ${muted ? "bg-status-want" : "bg-danger"}`} style={{ width: `${progress}%` }} />
              </View>
            )}
          </View>
        </BookPress>
      ))}
    </ScrollView>
  );
}
