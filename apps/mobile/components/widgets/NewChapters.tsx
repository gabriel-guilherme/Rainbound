import { Text, View } from "react-native";

import type { SpineBook } from "@rainbound/core/books/spine";
import { formatChapter, newChaptersLabel, WEEKDAY_LABELS } from "@rainbound/core/chapters/rules";
import type { loadNewChaptersData } from "@rainbound/core/widgets/chapters";

import { useWidgetData } from "@/lib/widgets/data";

import BookCardRow from "./parts/BookCardRow";
import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

const detailFor = (book: SpineBook) => `${newChaptersLabel(book.newChapters)} · leu o ${formatChapter(book.chapter ?? 0)}`;

/*
 * "Novos capítulos": mangás e webtoons acompanhados por capítulos com
 * capítulos lançados depois do último lido, dos mais atrasados para os
 * menos, e embaixo os em dia que saem nos próximos dias.
 * - wide: fileira de cartões;
 * - tall: lista com o "+N" de cada um.
 */
export default function NewChapters({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadNewChaptersData>("chapters", variant, look);

  if (!query.data) {
    return (
      <WidgetCard title="Novos capítulos">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { hasBooks, behind, upcoming, total } = query.data;

  return (
    <WidgetCard title="Novos capítulos">
      {!hasBooks ? (
        <Text className="font-sans text-sm leading-5 text-contrast/70">
          Nenhum mangá ou webtoon acompanhado por capítulos. Escolha “Acompanhar por: Capítulos” no cadastro ou na aba Detalhes.
        </Text>
      ) : (
        <View className="gap-4">
          {behind.length === 0 ? (
            <Text className="font-sans text-sm text-contrast/70">Você está em dia com tudo.</Text>
          ) : (
            <>
              <Text className="font-sans text-xs text-contrast/60">{total === 1 ? "1 capítulo para ler" : `${total} capítulos para ler`}</Text>

              {variant === "wide" ? (
                <BookCardRow items={behind.map(({ book }) => ({ book, detail: detailFor(book) }))} />
              ) : (
                <View className="gap-1">
                  {behind.map(({ book }) => (
                    <BookPress key={book.id} book={book} label={`${book.title}, ${detailFor(book)}`} className="flex-row items-center gap-3 bg-darkest/40 p-2">
                      <Cover uri={book.coverUrl} width={36} />
                      <View className="min-w-0 flex-1">
                        <Text numberOfLines={1} className="font-sans text-sm text-contrast">
                          {book.title}
                        </Text>
                        <Text className="font-sans text-xs text-contrast/60">leu o {formatChapter(book.chapter ?? 0)}</Text>
                      </View>
                      <View className="bg-danger px-2 py-0.5">
                        <Text className="font-sans-bold text-xs text-primary">+{book.newChapters}</Text>
                      </View>
                    </BookPress>
                  ))}
                </View>
              )}
            </>
          )}

          {upcoming.length > 0 && (
            <View>
              <Text className="font-sans text-[11px] uppercase tracking-[2px] text-contrast/55">Saem nos próximos dias</Text>
              <View className="mt-1.5">
                {upcoming.map(({ book, inDays }, index) => (
                  <View key={book.id} accessible className={`min-h-11 flex-row items-center justify-between gap-3 ${index > 0 ? "border-t border-contrast/10" : ""}`}>
                    <Text numberOfLines={1} className="min-w-0 shrink font-sans text-sm text-contrast">
                      {book.title}
                    </Text>
                    <Text className="shrink-0 font-sans text-xs text-contrast/55">
                      {inDays === 1 ? "amanhã" : WEEKDAY_LABELS[book.releaseWeekday as number].toLowerCase()}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}
    </WidgetCard>
  );
}
