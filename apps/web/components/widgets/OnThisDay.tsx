import type { ReactNode } from "react";

import { type SpineBook } from "@rainbound/core/books/spine";
import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";

import BookQuickLink from "@/components/books/BookQuickLink";

import BookStack from "./parts/BookStack";
import CoverThumb from "./parts/CoverThumb";
import SpineShelf from "./parts/SpineShelf";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadOnThisDayData } from "@rainbound/core/widgets/onthisday";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

type Memory = { book: SpineBook; verb: "started" | "finished"; yearsAgo: number; date: string };

/*
 * "Neste dia": o que a pessoa começou ou terminou nesta data (no fuso
 * dela) em anos anteriores, do mais recente para o mais antigo. Sem nada
 * no dia exato, vale a semana em volta ("Nesta semana"). Duas versões
 * (`look`): capas ou lombadas. No perfil, só os livros não privados.
 */
export default async function OnThisDay({ variant, look, owner, isOwner }: WidgetProps) {
  const { shown, isExactDay } = await loadWidgetData<typeof loadOnThisDayData>("onthisday", { variant, look, owner, isOwner });

  return (
    <WidgetCard title={isExactDay || shown.length === 0 ? "Neste dia" : "Nesta semana"}>
      {shown.length === 0 ? (
        <p className="text-sm text-contrast/60">Nada começado ou terminado nesta data em anos anteriores.</p>
      ) : (
        CONTENT[look][variant]({ memories: shown, isOwner })
      )}
    </WidgetCard>
  );
}

type ContentProps = { memories: Memory[]; isOwner: boolean };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverList },
  spine: { wide: SpineRow, tall: SpineStack },
};

function yearsLabel(years: number) {
  return `há ${years} ${years === 1 ? "ano" : "anos"}`;
}

function verbLabel(memory: Memory) {
  return memory.verb === "started" ? "começou" : "terminou";
}

function memoryKey(memory: Memory) {
  return `${memory.verb}-${memory.book.id}`;
}

function CoverRow({ memories, isOwner }: ContentProps) {
  return (
    <ul className={`${HORIZONTAL_SCROLL} gap-4`}>
      {memories.map((memory) => (
        <li key={memoryKey(memory)} className="w-24 shrink-0">
          <BookQuickLink bookId={memory.book.id} isOwner={isOwner} className="group block">
            <CoverThumb
              coverUrl={memory.book.coverUrl}
              width={96}
              className="shadow-[0_10px_16px_-10px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1"
            />
            <span className="mt-2 block truncate text-sm font-medium group-hover:text-danger">{memory.book.title}</span>
            <span className="block text-xs text-contrast/50">
              {verbLabel(memory)} {yearsLabel(memory.yearsAgo)}
            </span>
          </BookQuickLink>
        </li>
      ))}
    </ul>
  );
}

function CoverList({ memories, isOwner }: ContentProps) {
  return (
    <ul className={`${VERTICAL_SCROLL} flex flex-col`}>
      {memories.map((memory) => (
        <li key={memoryKey(memory)} className="border-t border-contrast/10 first:border-t-0">
          <BookQuickLink
            bookId={memory.book.id}
            isOwner={isOwner}
            className="group grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 py-2.5"
          >
            <CoverThumb coverUrl={memory.book.coverUrl} width={36} />
            <span className="min-w-0">
              <span className="block truncate font-medium group-hover:text-danger">{memory.book.title}</span>
              <span className="block text-xs text-contrast/55">{verbLabel(memory)}</span>
            </span>
            <span className="text-xs tabular-nums text-contrast/45">{yearsLabel(memory.yearsAgo)}</span>
          </BookQuickLink>
        </li>
      ))}
    </ul>
  );
}

function SpineRow({ memories, isOwner }: ContentProps) {
  /* A prateleira mostra cada livro uma vez (começou e terminou no mesmo dia: fica o "terminou"). */
  const unique = memories.filter((memory, index) => memories.findIndex((item) => item.book.id === memory.book.id) === index);

  return (
    <SpineShelf
      isOwner={isOwner}
      label="Livros desta data em anos anteriores"
      items={unique.map((memory) => ({
        book: memory.book,
        caption: `${memory.yearsAgo} ${memory.yearsAgo === 1 ? "ano" : "anos"}`,
      }))}
    />
  );
}

function SpineStack({ memories, isOwner }: ContentProps) {
  const unique = memories.filter((memory, index) => memories.findIndex((item) => item.book.id === memory.book.id) === index);

  return (
    <div className={VERTICAL_SCROLL}>
      <BookStack
        isOwner={isOwner}
        items={unique.map((memory) => ({
          book: memory.book,
          detail: `${verbLabel(memory)} ${yearsLabel(memory.yearsAgo)}`,
        }))}
      />
    </div>
  );
}
