import { ScrollView, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import BookSpine from "@/components/books/BookSpine";
import Plank from "@/components/books/Plank";

import { useWidget } from "../widgetContext";

/* As lombadas dos widgets ficam menores que as da estante (o site usa zoom 0.65). */
export const WIDGET_SPINE_SCALE = 0.6;

export type SpineShelfItem = {
  book: SpineBook;
  /* Rótulo curto acima da lombada (ex.: "92%", "47 d"). */
  caption?: string;
};

/*
 * Prateleira baixa de lombadas sobre a tábua, rolando de lado (versão
 * lombada larga dos widgets de livros). O espaço em cima deixa a fita e a
 * lombada abandonada (tombada) sem corte.
 */
export default function SpineShelf({ items, label, muted = false }: { items: SpineShelfItem[]; label: string; muted?: boolean }) {
  const { openBook, openActions } = useWidget();

  return (
    <View accessibilityLabel={label}>
      <Plank variant="card">
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="items-end gap-[3px] pt-3">
          {items.map(({ book, caption }, index) => (
            <View key={book.id} className="items-center justify-end gap-1.5" style={{ opacity: muted ? 0.6 : 1 }}>
              {caption && (
                <Text importantForAccessibility="no" className="font-sans text-[11px] text-contrast/70">
                  {caption}
                </Text>
              )}
              <BookSpine book={book} index={index} scale={WIDGET_SPINE_SCALE} onPress={() => openBook(book)} onLongPress={openActions} />
            </View>
          ))}
        </ScrollView>
      </Plank>
    </View>
  );
}
