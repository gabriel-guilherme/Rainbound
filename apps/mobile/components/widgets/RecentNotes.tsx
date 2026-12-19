import { ScrollView, Text, View } from "react-native";

import { getSpineLookForBook } from "@rainbound/core/books/spine";
import type { loadRecentNotesData } from "@rainbound/core/widgets/notes";

import { resolveColor } from "@/lib/colors";
import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type Note = WidgetData<typeof loadRecentNotesData>["notes"][number];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/*
 * "Notas recentes": as últimas anotações com o livro, a página e a data.
 * Capa pequena ao lado ou uma faixa na cor da lombada do livro (`look`);
 * em fileira na versão larga, em lista na lado a lado. Tocar abre o livro.
 */
export default function RecentNotes({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadRecentNotesData>("notes", variant, look);

  const cards = query.data?.notes.map((note) => <NoteCard key={note.id} note={note} spine={look === "spine"} wide={variant === "wide"} />);

  return (
    <WidgetCard title="Notas recentes">
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.notes.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nenhuma nota ainda. Escreva na aba Notas de um livro.</Text>
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3">
          {cards}
        </ScrollView>
      ) : (
        <View className="gap-2">{cards}</View>
      )}
    </WidgetCard>
  );
}

function NoteCard({ note, spine, wide }: { note: Note; spine: boolean; wide: boolean }) {
  const meta = [note.location, dateFormatter.format(new Date(note.createdAt))].filter(Boolean).join(" · ");

  return (
    <BookPress book={note.book} label={`“${note.text}”, ${note.book.title}, ${meta}`} className={`flex-row gap-3 bg-darkest/40 p-3 ${wide ? "w-72" : ""}`}>
      {spine ? (
        <View className="w-2.5" style={{ backgroundColor: resolveColor(getSpineLookForBook(note.book).background) }} />
      ) : (
        <Cover uri={note.book.coverUrl} width={40} />
      )}

      <View className="min-w-0 flex-1 gap-1.5">
        <Text numberOfLines={3} className="font-reading-italic text-[15px] leading-5 text-contrast/90">
          “{note.text}”
        </Text>
        <Text numberOfLines={1} className="font-sans text-xs text-contrast/60">
          <Text className="font-sans-medium text-contrast/85">{note.book.title}</Text>
          {meta ? ` · ${meta}` : ""}
        </Text>
      </View>
    </BookPress>
  );
}
