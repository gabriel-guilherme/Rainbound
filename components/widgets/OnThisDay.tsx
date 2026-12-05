import type { ReactNode } from "react";

import { visibleBooks } from "@/lib/books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "@/lib/books/spine";
import type { WidgetLook, WidgetVariant } from "@/lib/dashboardLayout";
import { prisma } from "@/lib/services/prisma";
import { addDays, dateKeyIn, dateKeyToUtc } from "@/lib/streak/rules";
import { todayIn } from "@/lib/streak/server";

import BookQuickLink from "@/components/books/BookQuickLink";

import BookStack from "./parts/BookStack";
import CoverThumb from "./parts/CoverThumb";
import SpineShelf from "./parts/SpineShelf";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/* Sem nada no dia exato, procura até tantos dias antes e depois. */
const NEARBY_DAYS = 3;

type Memory = { book: SpineBook; verb: "started" | "finished"; yearsAgo: number; date: string };

/*
 * "Neste dia": o que a pessoa começou ou terminou nesta data (no fuso
 * dela) em anos anteriores, do mais recente para o mais antigo. Sem nada
 * no dia exato, vale a semana em volta ("Nesta semana"). Duas versões
 * (`look`): capas ou lombadas. No perfil, só os livros não privados.
 */
export default async function OnThisDay({ variant, look, owner, isOwner }: WidgetProps) {
  const today = todayIn(owner.timeZone);
  const yearStart = dateKeyToUtc(`${today.slice(0, 4)}-01-01`);

  const rows = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      OR: [{ startedAt: { lt: yearStart } }, { finishedAt: { lt: yearStart } }],
    },
    include: spineBookInclude,
  });

  const memories: Memory[] = rows.flatMap((row) => {
    const book = toSpineBook(row);
    const events = [
      { verb: "started" as const, at: row.startedAt },
      { verb: "finished" as const, at: row.finishedAt },
    ];

    return events.flatMap(({ verb, at }) => {
      if (!at) return [];

      const date = dateKeyIn(at, owner.timeZone);
      const yearsAgo = Number(today.slice(0, 4)) - Number(date.slice(0, 4));

      return yearsAgo > 0 ? [{ book, verb, yearsAgo, date }] : [];
    });
  });

  /* "MM-DD" de hoje e dos dias em volta (o ano não importa). */
  const sameDay = (date: string, offset: number) => date.slice(5) === addDays(today, offset).slice(5);
  const exact = memories.filter((memory) => sameDay(memory.date, 0));
  const nearby = memories.filter((memory) =>
    Array.from({ length: NEARBY_DAYS * 2 + 1 }, (_, index) => index - NEARBY_DAYS).some((offset) =>
      sameDay(memory.date, offset),
    ),
  );
  const shown = (exact.length > 0 ? exact : nearby)
    .sort((a, b) => a.yearsAgo - b.yearsAgo || (a.verb === "finished" ? -1 : 1))
    .slice(0, 30);

  return (
    <WidgetCard title={exact.length > 0 || shown.length === 0 ? "Neste dia" : "Nesta semana"}>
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
