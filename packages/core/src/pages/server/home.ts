import { prisma } from "@rainbound/db";
import type { Prisma } from "@rainbound/db/client";
import { ReadingStatus } from "@rainbound/db/enums";

import { spineBookInclude, toSpineBook } from "../../books/spine";
import type { HomeSectionId } from "../../home/homeSections";
import { getUserPreferences } from "../../preferences/server/preferences";
import { getStreakSummary } from "../../streak/server/streak";

const continueReadingSelect = {
  id: true,
  title: true,
  coverUrl: true,
  filePath: true,
  progress: {
    select: {
      percentage: true,
      currentPosition: true,
      totalPositions: true,
      locator: true,
    },
  },
} satisfies Prisma.BookSelect;

/* O livro do "Continuar": o lido por último (pelo progresso) ou o mexido por último. */
async function findContinueReading(userId: string) {
  const where = { userId, status: ReadingStatus.READING } satisfies Prisma.BookWhereInput;

  const lastRead = await prisma.book.findFirst({
    where: { ...where, progress: { isNot: null } },
    orderBy: { progress: { updatedAt: "desc" } },
    select: continueReadingSelect,
  });

  return (
    lastRead ??
    prisma.book.findFirst({
      where,
      orderBy: { updatedAt: "desc" },
      select: continueReadingSelect,
    })
  );
}

/*
 * Início de quem está logado: "Continuar", sequência, preferências e o
 * conteúdo das seções escolhidas no aparelho (só busca o que elas mostram).
 */
export async function getHomeData(userId: string, timeZone: string, sections: HomeSectionId[]) {
  const [thoughts, recent, continueReading, streak, preferences] = await Promise.all([
    sections.includes("thoughts")
      ? prisma.$queryRaw<{ title: string; note: string }[]>`
          SELECT b.title, n.text AS note
          FROM "BookNote" n
          JOIN "Book" b ON b.id = n."bookId"
          WHERE b."userId" = ${userId}
          ORDER BY RANDOM()
          LIMIT 4
        `
      : [],

    sections.includes("recent")
      ? prisma.book.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 9,
          include: spineBookInclude,
        })
      : [],

    findContinueReading(userId),
    getStreakSummary(userId, timeZone),
    getUserPreferences(userId),
  ]);

  return { thoughts, recent: recent.map(toSpineBook), continueReading, streak, preferences };
}
