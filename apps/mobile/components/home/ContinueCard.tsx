import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { describeProgress } from "@/lib/home/describe";
import type { ContinueBook } from "@/lib/home/queries";

/*
 * "Continuar" apoiado no peitoril da janela: abre o leitor (ou a página do
 * livro, sem arquivo). Sem livro em andamento, o convite para a estante.
 */
export default function ContinueCard({ book }: { book: ContinueBook | null | undefined }) {
  if (book === undefined) return <View className="mx-4 h-[108px] bg-primary" />;

  if (!book) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/estante")}
        className="mx-4 gap-1 border-l-4 border-danger bg-primary px-4 py-4"
        style={{ boxShadow: "4px 4px 0 rgba(0,0,0,0.5)" }}
      >
        <Text className="font-display text-xl uppercase text-contrast">Nada em andamento</Text>
        <Text className="font-sans text-sm text-contrast/70">Escolha um livro na estante para começar.</Text>
      </Pressable>
    );
  }

  const percentage = Math.min(book.progress?.percentage ?? 0, 100);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Continuar ${book.title}. ${describeProgress(book)}`}
      onPress={() => router.push({ pathname: book.filePath ? "/ler/[id]" : "/livro/[id]", params: { id: String(book.id) } })}
      className="mx-4 flex-row gap-3.5 border-l-4 border-danger bg-primary p-3 active:opacity-90"
      style={{ boxShadow: "4px 4px 0 rgba(0,0,0,0.5)" }}
    >
      <View className="h-[84px] w-[58px] bg-darkest">
        {book.coverUrl && <Image source={book.coverUrl} contentFit="cover" style={{ width: 58, height: 84 }} />}
      </View>
      <View className="min-w-0 flex-1 justify-center gap-1.5">
        <Text className="font-sans-semibold text-[11px] uppercase tracking-[2px] text-danger">Continuar</Text>
        <Text numberOfLines={1} className="font-display text-xl uppercase leading-6 text-contrast">
          {book.title}
        </Text>
        <View className="h-1 bg-contrast/10">
          <View className="h-full bg-interaction" style={{ width: `${percentage}%` }} />
        </View>
        <Text className="font-sans text-xs text-contrast/70">{describeProgress(book)}</Text>
      </View>
    </Pressable>
  );
}
