import { prisma } from "@rainbound/db";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "../../../books/spine";
import { addDays, dateKeyIn, dateKeyToUtc } from "../../../streak/rules";
import { todayIn } from "../../../streak/server/streak";
import type { WidgetDataProps } from "../../../widgets/types";

/* Sem nada no dia exato, vale até NEARBY_DAYS dias antes ou depois. */
const NEARBY_DAYS = 3;

export type Memory = { book: SpineBook; verb: "started" | "finished"; yearsAgo: number; date: string };

/* "Neste dia": o que a pessoa começou ou terminou neste dia em anos anteriores. */
export async function loadOnThisDayData({ owner, isOwner }: WidgetDataProps) {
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

  return { shown, isExactDay: exact.length > 0 };
}
