import { Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import BookPress from "./BookPress";

/*
 * Lista curta de livros abaixo do destaque (versão capa lado a lado dos
 * widgets de livros): título à esquerda, um dado curto à direita.
 */
export default function BookLinkList({ label, items }: { label: string; items: { book: SpineBook; meta: string }[] }) {
  if (items.length === 0) return null;

  return (
    <View>
      <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/55">{label}</Text>

      <View className="mt-1.5">
        {items.map(({ book, meta }, index) => (
          <BookPress
            key={book.id}
            book={book}
            label={`${book.title}, ${meta}`}
            className={`min-h-11 flex-row items-center justify-between gap-3 ${index > 0 ? "border-t border-contrast/10" : ""}`}
          >
            <Text numberOfLines={1} className="min-w-0 shrink font-sans text-sm text-contrast">
              {book.title}
            </Text>
            <Text className="shrink-0 font-sans text-xs text-contrast/55">{meta}</Text>
          </BookPress>
        ))}
      </View>
    </View>
  );
}
