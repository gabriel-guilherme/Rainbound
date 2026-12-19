import { ScrollView, Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";
import { newChaptersLabel } from "@rainbound/core/chapters/rules";
import type { loadReleaseAgendaData } from "@rainbound/core/widgets/agenda";

import { useWidgetData } from "@/lib/widgets/data";
import palette from "@/theme/palette";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import SpineGroups from "./parts/SpineGroups";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/*
 * "Agenda da semana": mangás e webtoons em lançamento com dia da semana
 * marcado, separados pelo dia em que sai capítulo, começando por hoje. Os
 * com capítulos por ler levam o "+N".
 * - cover: na larga, os sete dias em colunas que rolam de lado; na lado a
 *   lado, só os dias com obras, em lista;
 * - spine: as lombadas de cada dia.
 */
export default function ReleaseAgenda({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadReleaseAgendaData>("agenda", variant, look);

  if (!query.data) {
    return (
      <WidgetCard title="Agenda da semana">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { hasBooks, days, withBooks } = query.data;

  return (
    <WidgetCard title="Agenda da semana">
      {!hasBooks ? (
        <Text className="font-sans text-sm leading-5 text-contrast/70">
          Nenhum mangá ou webtoon em lançamento com dia da semana marcado. Marque o dia na página da obra.
        </Text>
      ) : look === "spine" ? (
        <SpineGroups
          layout={variant === "wide" ? "row" : "stack"}
          groups={withBooks.map((day) => ({
            key: String(day.weekday),
            label: day.label,
            detail: `${day.books.length} ${day.books.length === 1 ? "obra" : "obras"}`,
            color: day.isToday ? palette.danger : undefined,
            books: day.books,
          }))}
        />
      ) : variant === "wide" ? (
        <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {days.map((day) => (
            <View key={day.weekday} className={`w-36 gap-2 p-2 ${day.isToday ? "border border-danger/50 bg-darkest/70" : "bg-darkest/30"}`}>
              <Text className={`font-sans text-xs uppercase tracking-[2px] ${day.isToday ? "text-danger" : "text-contrast/60"}`}>{day.label}</Text>
              {day.books.length === 0 ? (
                <Text className="font-sans text-xs text-contrast/30">—</Text>
              ) : (
                day.books.map((book) => <AgendaBook key={book.id} book={book} />)
              )}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View>
          {withBooks.map((day, index) => (
            <View key={day.weekday} className={`gap-1.5 py-2.5 ${index > 0 ? "border-t border-contrast/10" : ""}`}>
              <Text className={`font-sans text-xs uppercase tracking-[2px] ${day.isToday ? "text-danger" : "text-contrast/60"}`}>{day.label}</Text>
              {day.books.map((book) => (
                <AgendaBook key={book.id} book={book} />
              ))}
            </View>
          ))}
        </View>
      )}
    </WidgetCard>
  );
}

function AgendaBook({ book }: { book: SpineBook }) {
  return (
    <BookPress book={book} label={book.newChapters > 0 ? `${book.title}, ${newChaptersLabel(book.newChapters)}` : book.title} className="flex-row items-center gap-2">
      <Cover uri={book.coverUrl} width={24} />
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-sans text-sm text-contrast">
          {book.title}
        </Text>
        {book.newChapters > 0 && <Text className="font-sans text-[11px] text-danger">{newChaptersLabel(book.newChapters)}</Text>}
      </View>
    </BookPress>
  );
}
