import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../books/privacy";
import { estimatePages, spineBookInclude, toSpineBook, type SpineBook } from "../../books/spine";
import { prisma } from "@rainbound/db";
import { addDays, computeStreak, dateKeyIn, dateKeyToUtc, utcToDateKey, weekdayOf } from "../../streak/rules";
import { todayIn } from "../../streak/server/streak";

/*
 * Números dos widgets "Ano em leitura" e "Recordes", no fuso do dono.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type YearInReading = {
  year: number;
  /* Livros terminados em cada mês (0 = janeiro). */
  months: number[];
  /* Mês de hoje (0 a 11): os seguintes ainda não chegaram. */
  currentMonth: number;
  /* Terminados no ano, do mais recente para o mais antigo. */
  books: SpineBook[];
  /* Páginas dos terminados: as informadas ou estimadas pelo leitor (os sem nenhuma ficam fora). */
  pages: number;
  /* Média de dias entre começar e terminar (só os com as duas datas). */
  averageDays: number | null;
};

/* Livros terminados no ano de hoje (no fuso do dono). Para quem visita, sem os privados. */
export async function getYearInReading(userId: string, timeZone: string, isOwner: boolean): Promise<YearInReading> {
  const today = todayIn(timeZone);
  const year = Number(today.slice(0, 4));

  /* Um dia de folga nas pontas: o corte certo é pelo dia no fuso, embaixo. */
  const rows = await prisma.book.findMany({
    where: {
      userId,
      status: ReadingStatus.READ,
      finishedAt: { gte: dateKeyToUtc(addDays(`${year}-01-01`, -1)) },
      ...visibleBooks(isOwner),
    },
    orderBy: { finishedAt: "desc" },
    include: spineBookInclude,
  });

  const finished = rows.filter((row) => row.finishedAt && dateKeyIn(row.finishedAt, timeZone).startsWith(`${year}-`));
  const months = Array.from({ length: 12 }, () => 0);
  let pages = 0;
  const durations: number[] = [];

  for (const row of finished) {
    months[Number(dateKeyIn(row.finishedAt!, timeZone).slice(5, 7)) - 1] += 1;
    pages += estimatePages(row.format, row.progress?.totalPositions ?? null, row.pageCount) ?? 0;

    if (row.startedAt && row.finishedAt! >= row.startedAt) {
      durations.push(Math.max(1, Math.round((row.finishedAt!.getTime() - row.startedAt.getTime()) / DAY_MS)));
    }
  }

  return {
    year,
    months,
    currentMonth: Number(today.slice(5, 7)) - 1,
    books: finished.map(toSpineBook),
    pages,
    averageDays: durations.length
      ? Math.round(durations.reduce((sum, days) => sum + days, 0) / durations.length)
      : null,
  };
}

export type ReadingRecords = {
  totalSeconds: number;
  daysRead: number;
  bestDay: { date: string; seconds: number } | null;
  /* Média nos dias em que leu (não conta os dias parados). */
  averageSeconds: number;
  /* Dia da semana com mais tempo somado (0 = domingo); null sem leitura. */
  favoriteWeekday: number | null;
  /* Maior sequência de dias batendo a meta. */
  bestStreak: number;
};

/* Recordes de todo o tempo, dos registros da sequência (ReadingDay). */
export async function getReadingRecords(userId: string, timeZone: string): Promise<ReadingRecords> {
  const rows = await prisma.readingDay.findMany({
    where: { userId, seconds: { gt: 0 } },
    select: { date: true, seconds: true, goalMet: true },
  });

  let totalSeconds = 0;
  let bestDay: ReadingRecords["bestDay"] = null;
  const byWeekday = Array.from({ length: 7 }, () => 0);

  for (const row of rows) {
    const date = utcToDateKey(row.date);

    totalSeconds += row.seconds;
    byWeekday[weekdayOf(date)] += row.seconds;

    if (!bestDay || row.seconds > bestDay.seconds) bestDay = { date, seconds: row.seconds };
  }

  const favorite = Math.max(...byWeekday);
  const { best } = computeStreak(
    rows.filter((row) => row.goalMet).map((row) => utcToDateKey(row.date)),
    todayIn(timeZone),
  );

  return {
    totalSeconds,
    daysRead: rows.length,
    bestDay,
    averageSeconds: rows.length ? Math.round(totalSeconds / rows.length) : 0,
    favoriteWeekday: favorite > 0 ? byWeekday.indexOf(favorite) : null,
    bestStreak: best,
  };
}
