import { ScrollView, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";

import BookSpine from "@/components/books/BookSpine";
import Plank from "@/components/books/Plank";

import { useWidget } from "../widgetContext";

/* Lombadas menores que as das prateleiras dos widgets: cabem vários grupos na largura (o site usa 55%). */
const GROUP_SPINE_SCALE = 0.5;

export type SpineGroup = {
  key: string;
  /* Nome do grupo (série, prateleira) embaixo das lombadas. */
  label: string;
  /* Linha embaixo do nome (ex.: "5 de 12 lidos"). */
  detail: string;
  /* Cor do nome (ex.: a da prateleira). */
  color?: string;
  books: SpineBook[];
};

/*
 * Grupos de lombadas com o nome embaixo (versão lombada de "Séries em
 * andamento" e "Prateleiras"): cada grupo é um pedaço de prateleira.
 * - row: grupos lado a lado, rolando de lado (versão larga);
 * - stack: um embaixo do outro (lado a lado).
 */
export default function SpineGroups({ groups, layout, foreign = false }: { groups: SpineGroup[]; layout: "row" | "stack"; /* Livros de outras pessoas. */ foreign?: boolean }) {
  const { openBook, openActions } = useWidget();

  const items = groups.map((group) => (
    <View key={group.key} className={layout === "row" ? "max-w-64" : ""}>
      <Plank variant="card">
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} accessibilityLabel={group.label} contentContainerClassName="items-end gap-[3px] pt-3">
          {group.books.map((book, index) => (
            <BookSpine key={book.id} book={book} index={index} scale={GROUP_SPINE_SCALE} onPress={() => openBook(book, !foreign)} onLongPress={openActions} />
          ))}
        </ScrollView>
      </Plank>

      <View className="mt-2 min-w-0">
        <Text numberOfLines={1} className="font-sans-medium text-sm text-contrast" style={group.color ? { color: group.color } : undefined}>
          {group.label}
        </Text>
        <Text className="font-sans text-xs text-contrast/60">{group.detail}</Text>
      </View>
    </View>
  ));

  if (layout === "stack") return <View className="gap-5">{items}</View>;

  return (
    <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="items-end gap-6">
      {items}
    </ScrollView>
  );
}
