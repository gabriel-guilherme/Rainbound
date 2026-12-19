import { Text, View } from "react-native";

import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";

import Plank from "@/components/books/Plank";
import { resolveColor } from "@/lib/colors";

import BookPress from "./BookPress";

export type BookStackItem = {
  book: SpineBook;
  /* Texto à direita do título (ex.: "45%", "há 40 dias"). */
  detail: string;
  /* 0 a 100: a linha embaixo do livro; sem valor, sem linha (ex.: fila). */
  progress?: number;
};

/*
 * Pilha de livros deitados (versão lombada lado a lado dos widgets de
 * livros): a espessura vem das páginas, a linha embaixo mostra o
 * progresso. Largura e desalinhamento saem do livro (cada um fica sempre
 * no mesmo lugar), como no site.
 */
export default function BookStack({ items, muted = false }: { items: BookStackItem[]; muted?: boolean }) {
  return (
    <Plank variant="card">
      <View className="gap-0.5 pt-2">
        {items.map(({ book, detail, progress }) => {
          const look = getSpineLookForBook(book);
          const foreground = resolveColor(look.foreground);

          return (
            <BookPress
              key={book.id}
              book={book}
              label={`${book.title}, ${detail}`}
              className="min-h-8 flex-row items-center justify-between gap-3 px-3.5"
              style={{
                width: `${70 + (look.height % 4) * 7}%`,
                height: Math.max(Math.round(look.width * 0.72), 32),
                marginLeft: (book.id * 5) % 9,
                backgroundColor: resolveColor(look.background),
                opacity: muted ? 0.6 : 1,
              }}
            >
              <Text numberOfLines={1} className="min-w-0 shrink font-display-bold text-lg uppercase tracking-[0.5px]" style={{ color: foreground }}>
                {book.title}
              </Text>
              <Text className="shrink-0 font-sans text-[11px] opacity-75" style={{ color: foreground }}>
                {detail}
              </Text>

              <View className="absolute left-0 right-0 top-0 h-[3px] bg-white/5" />
              {progress !== undefined && (
                <View className="absolute bottom-0 left-0 h-[3px]" style={{ width: `${progress}%`, backgroundColor: resolveColor(look.accent) }} />
              )}
            </BookPress>
          );
        })}
      </View>
    </Plank>
  );
}
