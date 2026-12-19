import { ScrollView, Text, View } from "react-native";

import type { loadYearData } from "@rainbound/core/widgets/year";

import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import Cover from "@/components/books/Cover";
import SpineShelf from "./parts/SpineShelf";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type Year = WidgetData<typeof loadYearData>["year"];

const MONTH_INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const numberFormatter = new Intl.NumberFormat("pt-BR");
/* Livros do ano mostrados embaixo (os primeiros 60, como no site). */
const MAX_BOOKS = 60;

/*
 * "Ano em leitura": livros terminados no ano (no fuso do dono), uma barra
 * por mês, as páginas e o tempo médio para terminar. Embaixo, os livros do
 * ano: capas (fileira na larga, grade na lado a lado) ou lombadas.
 */
export default function YearWidget({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadYearData>("year", variant, look);

  if (!query.data) {
    return (
      <WidgetCard title="Ano em leitura">
        <WidgetState query={query} />
      </WidgetCard>
    );
  }

  const { year } = query.data;
  const books = year.books.slice(0, MAX_BOOKS);

  return (
    <WidgetCard title={`${year.year} em leitura`}>
      <Numbers year={year} />
      <MonthBars year={year} />

      {books.length > 0 &&
        (look === "spine" ? (
          <SpineShelf label={`Livros terminados em ${year.year}`} items={books.map((book) => ({ book }))} />
        ) : variant === "wide" ? (
          <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {books.map((book) => (
              <BookPress key={book.id} book={book}>
                <Cover uri={book.coverUrl} width={56} />
              </BookPress>
            ))}
          </ScrollView>
        ) : (
          <View className="flex-row flex-wrap gap-1.5">
            {books.slice(0, 18).map((book) => (
              <BookPress key={book.id} book={book} style={{ width: "15%" }}>
                <Cover uri={book.coverUrl} width={40} />
              </BookPress>
            ))}
          </View>
        ))}
    </WidgetCard>
  );
}

function Numbers({ year }: { year: Year }) {
  const total = year.books.length;
  const items = [
    { label: total === 1 ? "livro lido" : "livros lidos", value: numberFormatter.format(total) },
    { label: "páginas", value: year.pages ? numberFormatter.format(year.pages) : "–" },
    {
      label: year.averageDays === 1 ? "dia, em média, para terminar" : "dias, em média, para terminar",
      value: year.averageDays === null ? "–" : numberFormatter.format(year.averageDays),
    },
  ];

  return (
    <View className="flex-row flex-wrap gap-x-6 gap-y-2">
      {items.map((item) => (
        <View key={item.label} accessible className="flex-row items-baseline gap-1.5">
          <Text className="font-display text-[28px] text-contrast">{item.value}</Text>
          <Text className="font-sans text-xs text-contrast/60">{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

/* Uma barra por mês; os que ainda não chegaram ficam apagados. */
function MonthBars({ year }: { year: Year }) {
  const max = Math.max(1, ...year.months);

  return (
    <View accessibilityLabel="Livros terminados por mês" className="flex-row items-end gap-1.5">
      {year.months.map((count, month) => (
        <View
          key={month}
          accessible
          accessibilityLabel={`${MONTH_NAMES[month]}: ${count} ${count === 1 ? "livro" : "livros"}`}
          className="flex-1 items-center gap-1"
          style={{ opacity: month > year.currentMonth ? 0.35 : 1 }}
        >
          <Text className="font-sans text-[11px] text-contrast/60">{count > 0 ? count : " "}</Text>
          <View className="h-12 w-full justify-end bg-darkest/40">
            <View className={`w-full ${month === year.currentMonth ? "bg-danger" : "bg-status-read"}`} style={{ height: `${(count / max) * 100}%` }} />
          </View>
          <Text className="font-sans text-[11px] text-contrast/60">{MONTH_INITIALS[month]}</Text>
        </View>
      ))}
    </View>
  );
}
