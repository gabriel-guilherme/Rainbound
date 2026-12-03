import { AccountStatus, ReadingStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";
import { dateKeyToUtc } from "@/lib/streak/rules";

import { COMMUNITY_MONTH_DAYS, COMMUNITY_WEEK_DAYS } from "./rules";
import { DAY_MS, VISIBLE_BOOK } from "./server";

export type CommunityNumbers = {
  /* Tempo de leitura (sequência) nos últimos COMMUNITY_WEEK_DAYS dias. */
  weekSeconds: number;
  weekReaders: number;
  /* Leituras terminadas (livros públicos) nos últimos COMMUNITY_MONTH_DAYS dias. */
  monthFinished: number;
  monthPages: number;
};

/* Dia (UTC, sem hora) de N dias atrás, para comparar com ReadingDay.date. */
function dayDaysAgo(days: number) {
  return dateKeyToUtc(new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10));
}

/* Números de todo mundo, sem nomes: tempo lido na semana e leituras terminadas no mês. */
export async function getCommunityNumbers(): Promise<CommunityNumbers> {
  const weekDays = {
    user: { status: AccountStatus.APPROVED },
    date: { gte: dayDaysAgo(COMMUNITY_WEEK_DAYS - 1) },
    seconds: { gt: 0 },
  };
  const monthFinished = {
    ...VISIBLE_BOOK,
    status: ReadingStatus.READ,
    finishedAt: { gte: new Date(Date.now() - COMMUNITY_MONTH_DAYS * DAY_MS) },
  };

  const [week, weekReaders, finished, pages] = await Promise.all([
    prisma.readingDay.aggregate({ where: weekDays, _sum: { seconds: true } }),
    prisma.readingDay.groupBy({ by: ["userId"], where: weekDays }),
    prisma.book.count({ where: monthFinished }),
    prisma.book.aggregate({ where: monthFinished, _sum: { pageCount: true } }),
  ]);

  return {
    weekSeconds: week._sum.seconds ?? 0,
    weekReaders: weekReaders.length,
    monthFinished: finished,
    monthPages: pages._sum.pageCount ?? 0,
  };
}
