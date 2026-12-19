import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadOnThisDayData } from "@rainbound/core/widgets/onthisday";

import { useWidgetData, type WidgetData } from "@/lib/widgets/data";

import BookPress from "./parts/BookPress";
import BookStack from "./parts/BookStack";
import Cover from "@/components/books/Cover";
import SpineShelf from "./parts/SpineShelf";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

type Memory = WidgetData<typeof loadOnThisDayData>["shown"][number];

const yearsLabel = (years: number) => `há ${years} ${years === 1 ? "ano" : "anos"}`;
const verbLabel = (memory: Memory) => (memory.verb === "started" ? "começou" : "terminou");
const memoryKey = (memory: Memory) => `${memory.verb}-${memory.book.id}`;
/* Nas lombadas, cada livro uma vez (começou e terminou no mesmo dia: fica o "terminou"). */
const unique = (memories: Memory[]) => memories.filter((memory, index) => memories.findIndex((item) => item.book.id === memory.book.id) === index);

/*
 * "Neste dia": o que a pessoa começou ou terminou nesta data em anos
 * anteriores, do mais recente para o mais antigo. Sem nada no dia exato,
 * vale a semana em volta ("Nesta semana"). As quatro versões do site.
 */
export default function OnThisDay({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadOnThisDayData>("onthisday", variant, look);
  const data = query.data;

  return (
    <WidgetCard title={!data || data.isExactDay || data.shown.length === 0 ? "Neste dia" : "Nesta semana"}>
      {!data ? (
        <WidgetState query={query} />
      ) : data.shown.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nada começado ou terminado nesta data em anos anteriores.</Text>
      ) : (
        CONTENT[look][variant]({ memories: data.shown })
      )}
    </WidgetCard>
  );
}

type ContentProps = { memories: Memory[] };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverList },
  spine: { wide: SpineRow, tall: SpineStack },
};

function CoverRow({ memories }: ContentProps) {
  return (
    <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} contentContainerClassName="gap-4">
      {memories.map((memory) => (
        <BookPress key={memoryKey(memory)} book={memory.book} label={`${memory.book.title}, ${verbLabel(memory)} ${yearsLabel(memory.yearsAgo)}`} className="w-24 gap-1">
          <Cover uri={memory.book.coverUrl} width={96} />
          <Text numberOfLines={1} className="mt-1 font-sans-medium text-sm text-contrast">
            {memory.book.title}
          </Text>
          <Text className="font-sans text-xs text-contrast/55">
            {verbLabel(memory)} {yearsLabel(memory.yearsAgo)}
          </Text>
        </BookPress>
      ))}
    </ScrollView>
  );
}

function CoverList({ memories }: ContentProps) {
  return (
    <View>
      {memories.map((memory, index) => (
        <BookPress
          key={memoryKey(memory)}
          book={memory.book}
          label={`${memory.book.title}, ${verbLabel(memory)} ${yearsLabel(memory.yearsAgo)}`}
          className={`flex-row items-center gap-3 py-2.5 ${index > 0 ? "border-t border-contrast/10" : ""}`}
        >
          <Cover uri={memory.book.coverUrl} width={36} />
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="font-sans-medium text-[15px] text-contrast">
              {memory.book.title}
            </Text>
            <Text className="font-sans text-xs text-contrast/60">{verbLabel(memory)}</Text>
          </View>
          <Text className="font-sans text-xs text-contrast/50">{yearsLabel(memory.yearsAgo)}</Text>
        </BookPress>
      ))}
    </View>
  );
}

function SpineRow({ memories }: ContentProps) {
  return (
    <SpineShelf
      label="Livros desta data em anos anteriores"
      items={unique(memories).map((memory) => ({ book: memory.book, caption: `${memory.yearsAgo} ${memory.yearsAgo === 1 ? "ano" : "anos"}` }))}
    />
  );
}

function SpineStack({ memories }: ContentProps) {
  return <BookStack items={unique(memories).map((memory) => ({ book: memory.book, detail: `${verbLabel(memory)} ${yearsLabel(memory.yearsAgo)}` }))} />;
}
