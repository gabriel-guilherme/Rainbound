import { prisma } from "@rainbound/db";
import { ContentType, ReleaseStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "../../../books/spine";
import { WEEKDAY_LABELS } from "../../../chapters/rules";
import { weekdayOf } from "../../../streak/rules";
import { todayIn } from "../../../streak/server/streak";
import type { WidgetDataProps } from "../../../widgets/types";

export type AgendaDay = { weekday: number; label: string; isToday: boolean; books: SpineBook[] };

/* "Agenda de lançamentos": as obras em andamento por dia da semana, a partir de hoje. */
export async function loadReleaseAgendaData({ owner, isOwner }: WidgetDataProps) {
  const rows = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      byChapters: true,
      seriesId: null,
      type: { in: [ContentType.MANGA, ContentType.WEBTOON] },
      releaseStatus: ReleaseStatus.ONGOING,
      releaseWeekday: { not: null },
    },
    orderBy: { title: "asc" },
    include: spineBookInclude,
  });

  const today = weekdayOf(todayIn(owner.timeZone));
  const days: AgendaDay[] = Array.from({ length: 7 }, (_, offset) => {
    const weekday = (today + offset) % 7;

    return {
      weekday,
      label: offset === 0 ? "Hoje" : offset === 1 ? "Amanhã" : WEEKDAY_LABELS[weekday],
      isToday: offset === 0,
      books: rows.filter((row) => row.releaseWeekday === weekday).map(toSpineBook),
    };
  });

  return { hasBooks: rows.length > 0, days, withBooks: days.filter((day) => day.books.length > 0) };
}
