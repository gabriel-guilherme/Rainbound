import { AccountStatus, ReadingStatus, type ContentType } from "@/generated/prisma/enums";
import { statusLabel } from "@/lib/books/labels";
import { getAvatar, type Avatar } from "@/lib/profile/avatar";
import { prisma } from "@/lib/services/prisma";

import { ALSO_READ_SIZE } from "./rules";
import { DAY_MS, VISIBLE, VISIBLE_BOOK, type ExploreItem } from "./server";
import { getWorkShelfTags, type ShelfTag } from "./shelves";

/* Página de uma obra no Explorar (/explorar/obra/[id]). */
export type FollowedReader = {
  username: string;
  avatar: Avatar;
  status: string;
  rating: number | null;
};

export type ExploreWorkPage = {
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  coverUrl: string | null;
  readers: number;
  average: number | null;
  raters: number;
  /* Pessoas por nota (5 a 1), com a média de cada uma arredondada. */
  ratings: { stars: number; count: number }[];
  /* Pessoas por status, pelo exemplar mexido por último. */
  statuses: { status: ReadingStatus; count: number }[];
  /* Lendo agora e onde estão, em média (%). */
  readingNow: { count: number; averageProgress: number | null };
  /* Mediana de dias entre começar e terminar, de quem leu (com as duas datas). */
  finishDays: { median: number; samples: number } | null;
  /* Quem terminou entre quem terminou ou abandonou, e onde quem abandonou parou (%). */
  completion: { rate: number; finished: number; abandoned: number; abandonedAt: number | null } | null;
  shelves: ShelfTag[];
  mine: { id: number; status: ReadingStatus } | null;
  followed: FollowedReader[];
  alsoRead: (Pick<ExploreItem, "id" | "title" | "creator" | "type" | "coverUrl"> & { shared: number })[];
};

const STATUS_ORDER = [ReadingStatus.READ, ReadingStatus.READING, ReadingStatus.WANT_TO_READ, ReadingStatus.ABANDONED];

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

type Person = {
  ratings: number[];
  status: ReadingStatus;
  percentage: number | null;
  startedAt: Date | null;
  finishedAt: Date | null;
};

/*
 * Obra fora de série com os números de todo mundo, como as pessoas a
 * leem (lendo agora, tempo até terminar, quem termina), as prateleiras
 * em que ela aparece, quem você segue que a tem (só perfis públicos) e o
 * que mais aparece na estante de quem a tem. Null se não existe, é volume
 * de série ou ninguém (nem você) a tem.
 */
export async function getExploreWork(viewerId: string, id: number): Promise<ExploreWorkPage | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  const work = await prisma.work.findFirst({
    where: { id, seriesId: null },
    select: { id: true, title: true, creator: true, type: true, coverUrl: true },
  });

  if (!work) return null;

  const visible = { ...VISIBLE_BOOK, workId: id };

  const [books, mine, followedBooks, alsoRead, shelves] = await Promise.all([
    prisma.book.findMany({
      where: visible,
      select: {
        userId: true,
        rating: true,
        status: true,
        startedAt: true,
        finishedAt: true,
        progress: { select: { percentage: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.book.findFirst({
      where: { workId: id, userId: viewerId },
      select: { id: true, status: true },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.book.findMany({
      where: {
        ...visible,
        userId: { not: viewerId },
        user: {
          status: AccountStatus.APPROVED,
          isProfilePublic: true,
          username: { not: null },
          followers: { some: { followerId: viewerId } },
        },
      },
      select: {
        status: true,
        rating: true,
        user: {
          select: { id: true, name: true, username: true, displayUsername: true, avatarColor: true, avatarLetter: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 24,
    }),
    /* Em SQL: conta pessoas distintas por obra (o groupBy do client conta livros). */
    prisma.$queryRaw<ExploreWorkPage["alsoRead"]>`
      WITH readers AS (
        SELECT DISTINCT b."userId"
        FROM "Book" b JOIN "User" u ON u.id = b."userId"
        WHERE b."workId" = ${id} AND ${VISIBLE}
      )
      SELECT w.id, w.title, w.creator, w.type, w."coverUrl", COUNT(DISTINCT b."userId")::int AS shared
      FROM "Book" b
      JOIN "Work" w ON w.id = b."workId"
      JOIN "User" u ON u.id = b."userId"
      WHERE b."userId" IN (SELECT "userId" FROM readers)
        AND w.id <> ${id} AND w."seriesId" IS NULL AND ${VISIBLE}
      GROUP BY w.id
      ORDER BY shared DESC, w.title
      LIMIT ${ALSO_READ_SIZE}
    `,
    getWorkShelfTags(id),
  ]);

  if (books.length === 0 && !mine) return null;

  /* Uma linha por pessoa: a nota média dela e o exemplar mexido por último. */
  const people = new Map<string, Person>();

  for (const book of books) {
    if (!book.userId) continue;

    const person = people.get(book.userId) ?? {
      ratings: [],
      status: book.status,
      percentage: book.progress?.percentage ?? null,
      startedAt: book.startedAt,
      finishedAt: book.finishedAt,
    };

    if (book.rating) person.ratings.push(book.rating);
    people.set(book.userId, person);
  }

  const everyone = [...people.values()];
  const personalRatings = everyone.flatMap((person) => {
    const value = mean(person.ratings);
    return value === null ? [] : [value];
  });

  const statusCounts = new Map<ReadingStatus, number>();

  for (const person of everyone) {
    statusCounts.set(person.status, (statusCounts.get(person.status) ?? 0) + 1);
  }

  const reading = everyone.filter((person) => person.status === ReadingStatus.READING);
  const readingProgress = mean(reading.flatMap((person) => (person.percentage ? [person.percentage] : [])));

  const finishDays = everyone.flatMap((person) => {
    if (person.status !== ReadingStatus.READ || !person.startedAt || !person.finishedAt) return [];

    const days = (person.finishedAt.getTime() - person.startedAt.getTime()) / DAY_MS;

    return days >= 0 ? [Math.max(1, Math.round(days))] : [];
  });

  const finished = statusCounts.get(ReadingStatus.READ) ?? 0;
  const abandoned = statusCounts.get(ReadingStatus.ABANDONED) ?? 0;
  const abandonedAt = mean(
    everyone.flatMap((person) =>
      person.status === ReadingStatus.ABANDONED && person.percentage ? [person.percentage] : [],
    ),
  );

  /* Uma linha por pessoa seguida (o exemplar mais recente). */
  const followed = new Map<string, FollowedReader>();

  for (const book of followedBooks) {
    if (!book.user || followed.has(book.user.id)) continue;

    followed.set(book.user.id, {
      username: book.user.displayUsername ?? book.user.username!,
      avatar: getAvatar(book.user),
      status: statusLabel[book.status],
      rating: book.rating,
    });
  }

  return {
    ...work,
    readers: people.size,
    average: mean(personalRatings),
    raters: personalRatings.length,
    ratings: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: personalRatings.filter((value) => Math.round(value) === stars).length,
    })),
    statuses: STATUS_ORDER.map((status) => ({ status, count: statusCounts.get(status) ?? 0 })),
    readingNow: {
      count: reading.length,
      averageProgress: readingProgress === null ? null : Math.round(readingProgress),
    },
    finishDays: finishDays.length ? { median: Math.round(median(finishDays)), samples: finishDays.length } : null,
    completion:
      finished + abandoned > 0
        ? {
            rate: Math.round((finished / (finished + abandoned)) * 100),
            finished,
            abandoned,
            abandonedAt: abandonedAt === null ? null : Math.round(abandonedAt),
          }
        : null,
    shelves,
    mine,
    followed: [...followed.values()],
    alsoRead,
  };
}
