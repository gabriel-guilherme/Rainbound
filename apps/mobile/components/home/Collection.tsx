import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import BookSpine from "@/components/books/BookSpine";
import BookSheet from "@/components/books/BookSheet";
import Cover from "@/components/books/Cover";
import Plank from "@/components/books/Plank";
import palette from "@/theme/palette";

/* Posições na prateleira que mostram a capa de frente, como numa livraria (as do site). */
const FACED_OUT = new Set([0, 4]);

/*
 * "Adicionados recentemente" (core/homeSections.ts): os últimos livros numa
 * prateleira que rola de lado, com algumas capas de frente. Tocar num livro
 * abre o resumo dele.
 */
export default function Collection({ books }: { books: SpineBook[] }) {
  const [open, setOpen] = useState<SpineBook | null>(null);

  return (
    <View className="gap-3">
      <View className="flex-row items-end justify-between gap-3 px-4">
        <View className="shrink">
          <Text className="font-sans text-xs uppercase tracking-[2.4px] text-danger">Sua coleção</Text>
          <Text accessibilityRole="header" className="mt-1.5 font-display text-[30px] uppercase leading-[30px] text-contrast">
            Adicionados{"\n"}recentemente
          </Text>
        </View>

        <Pressable accessibilityRole="link" accessibilityLabel="Ver a estante inteira" onPress={() => router.push("/estante")} hitSlop={10} className="flex-row items-center gap-1.5">
          <Text className="font-display text-[15px] uppercase text-contrast">Estante</Text>
          <ArrowRight size={15} color={palette.contrast} />
        </Pressable>
      </View>

      {books.length === 0 ? (
        <Text className="px-4 py-6 font-reading-italic text-xl text-contrast/70">Sua estante ainda está vazia.</Text>
      ) : (
        <View>
          <Plank variant="shelf">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="items-end gap-[3px] px-4 pt-6">
              {books.map((book, index) =>
                FACED_OUT.has(index) ? (
                  <Pressable
                    key={book.id}
                    accessibilityRole="button"
                    accessibilityLabel={book.title}
                    onPress={() => setOpen(book)}
                    className="mx-2.5"
                    style={{ boxShadow: "4px 0 0 rgba(0, 0, 0, 0.35), 0 10px 16px -8px rgba(0, 0, 0, 0.8)" }}
                  >
                    <Cover uri={book.coverUrl} width={96} />
                  </Pressable>
                ) : (
                  <BookSpine key={book.id} book={book} index={index} onPress={() => setOpen(book)} />
                ),
              )}
            </ScrollView>
          </Plank>
        </View>
      )}

      <BookSheet book={open} onClose={() => setOpen(null)} />
    </View>
  );
}
