import { Pressable, Text, View } from "react-native";

import { statusLabel, typeLabel } from "@rainbound/core/books/labels";
import type { SpineBook } from "@rainbound/core/books/spine";
import { formatChapter } from "@rainbound/core/chapters/rules";

import Cover from "@/components/books/Cover";
import { statusColors } from "@/lib/status";

/*
 * Capa de um livro na estante (como o BookPoster do site): a imagem (ou,
 * sem capa, um bloco na cor da lombada com o título), o selo do status, o
 * título e o progresso. Tocar abre o livro na gaveta; segurar liga a
 * seleção em massa; marcada, ganha o contorno e o ✓.
 */
export default function CoverCard({
  book,
  width,
  marked = false,
  onPress,
  onLongPress,
}: {
  book: SpineBook;
  width: number;
  marked?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const progress =
    book.chapter != null ? `cap. ${formatChapter(book.chapter)}` : book.percentage > 0 ? `${Math.round(book.percentage)}%` : "";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${book.title}, ${statusLabel[book.status]}`}
      accessibilityState={{ selected: marked }}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={{ width }}
      className="gap-1.5"
    >
      <Cover uri={book.coverUrl} width={width} book={book}>
        <View className="absolute right-1.5 top-1.5 h-5 flex-row items-center gap-1 bg-darkest/80 px-1.5">
          <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: statusColors[book.status] }} />
          <Text className="font-sans-semibold text-[10px] text-contrast">{statusLabel[book.status]}</Text>
        </View>

        {book.newChapters > 0 && (
          <View className="absolute left-1.5 top-1.5 bg-danger px-1.5 py-0.5">
            <Text className="font-sans-bold text-[10px] text-primary">+{book.newChapters}</Text>
          </View>
        )}

        {marked && (
          <View pointerEvents="none" className="absolute inset-0 items-center justify-center border-2 border-danger bg-darkest/40">
            <View className="h-7 w-7 items-center justify-center bg-danger">
              <Text className="font-sans-bold text-base text-primary">✓</Text>
            </View>
          </View>
        )}
      </Cover>

      <Text numberOfLines={1} className="font-sans-semibold text-[13px] text-contrast">
        {book.title}
      </Text>
      <View className="-mt-1 flex-row justify-between">
        <Text className="font-sans text-[11px] text-contrast/70">{typeLabel[book.type]}</Text>
        <Text className="font-sans text-[11px] text-contrast/70">{progress}</Text>
      </View>
    </Pressable>
  );
}
