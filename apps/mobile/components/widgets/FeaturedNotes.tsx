import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { getSpineLookForBook } from "@rainbound/core/books/spine";
import type { loadFeaturedNotesData } from "@rainbound/core/widgets/highlights";

import { resolveColor } from "@/lib/colors";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import FeaturedNotesArrangeSheet from "./FeaturedNotesArrangeSheet";
import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type Note = WidgetData<typeof loadFeaturedNotesData>["notes"][number];

/*
 * "Anotações em destaque" (regras em core/books/featuredNotes.ts): as
 * anotações que a pessoa escolheu mostrar, na ordem dela. Capa pequena ao
 * lado ou faixa na cor da lombada (`look`); "Arrumar" muda a ordem.
 */
export default function FeaturedNotes({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadFeaturedNotesData>("highlights", variant, look);
  const [arranging, setArranging] = useState(false);
  const notes = query.data?.notes ?? [];
  const cards = notes.map((note) => <NoteCard key={note.id} note={note} spine={look === "spine"} wide={variant === "wide"} />);

  return (
    <WidgetCard title="Anotações em destaque" action={notes.length > 1 ? { label: "Arrumar", onPress: () => setArranging(true) } : undefined}>
      {!query.data ? (
        <WidgetState query={query} />
      ) : notes.length === 0 ? (
        <Text className="font-sans text-sm leading-5 text-contrast/70">
          Escolha as anotações que quer mostrar: na aba Notas de um livro, toque em “Destacar no perfil”.
        </Text>
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {cards}
        </ScrollView>
      ) : (
        <View className="gap-2">{cards}</View>
      )}

      <FeaturedNotesArrangeSheet visible={arranging} notes={notes} onClose={() => setArranging(false)} onMoved={() => void query.refetch()} />
    </WidgetCard>
  );
}

function NoteCard({ note, spine, wide }: { note: Note; spine: boolean; wide: boolean }) {
  return (
    <BookPress book={note.book} label={`“${note.text}”, ${note.book.title}`} className={`flex-row gap-3 bg-darkest/40 p-3 ${wide ? "w-72" : ""}`}>
      {spine ? (
        <View className="w-2.5" style={{ backgroundColor: resolveColor(getSpineLookForBook(note.book).background) }} />
      ) : (
        <Cover uri={note.book.coverUrl} width={40} />
      )}

      <View className="min-w-0 flex-1 gap-1.5">
        <Text numberOfLines={4} className="font-reading-italic text-[15px] leading-5 text-contrast/90">
          “{note.text}”
        </Text>
        <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
          <Text className="font-sans-medium text-contrast/85">{note.book.title}</Text>
          {note.location ? ` · ${note.location}` : ""}
        </Text>
      </View>
    </BookPress>
  );
}
