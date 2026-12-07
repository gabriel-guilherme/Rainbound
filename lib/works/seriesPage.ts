import { AccountStatus, ReadingStatus, type ContentType } from "@/generated/prisma/enums";
import { getAvatar } from "@/lib/profile/avatar";
import { prisma } from "@/lib/services/prisma";

import { getAlsoRead, type AlsoReadItem } from "./alsoRead";
import { plural } from "./rules";
import { VISIBLE_BOOK } from "./server";
import type { FollowedReader } from "./workPage";

/* Página de uma série no Explorar (/explorar/serie/[id]). */

export type ExploreSeriesVolume = {
  id: number;
  volumeNumber: number | null;
  title: string;
  coverUrl: string | null;
  readers: number;
  average: number | null;
  /* O exemplar de quem vê (inclusive privado). */
  mine: { id: number; status: ReadingStatus } | null;
};

export type ExploreSeriesPage = {
  id: number;
  name: string;
  creator: string | null;
  type: ContentType;
  coverUrl: string | null;
  totalVolumes: number | null;
  /* Pessoas com algum volume; a nota de cada uma é a média dos volumes que avaliou. */
  readers: number;
  average: number | null;
  raters: number;
  ratings: { stars: number; count: number }[];
  /* Pessoas com algum volume em "Lendo" e em "Quero ler". */
  readingNow: number;
  wanting: number;
  volumes: ExploreSeriesVolume[];
  /* A série de quem vê, na estante dela. */
  mine: { id: number } | null;
  /*
   * As séries de quem vê do mesmo tipo, para "Adicionar a uma série" na
   * janela de um volume (`linked`: a ligada a esta série do Explorar).
   */
  myTypeSeries: { id: number; name: string; linked: boolean }[];
  followed: FollowedReader[];
  alsoRead: AlsoReadItem[];
};

function mean(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

/*
 * Série compartilhada com os números de todo mundo (anônimos, só livros
 * públicos de contas aprovadas), os volumes, quem você segue que tem
 * algum (perfis públicos) e o "quem leu também leu". Null se não existe
 * ou ninguém (nem você) tem algum volume. Visitante (`viewerId` null): sem
 * os volumes e a série dele nem quem ele segue.
 */
export async function getExploreSeries(viewerId: string | null, id: number): Promise<ExploreSeriesPage | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;

  const series = await prisma.workSeries.findUnique({
    where: { id },
    select: { id: true, name: true, creator: true, type: true, coverUrl: true, totalVolumes: true },
  });

  if (!series) return null;

  const [volumes, myBooks, mySeries, followedBooks, alsoRead, myTypeSeries] = await Promise.all([
    prisma.work.findMany({
      where: { seriesId: id },
      orderBy: [{ volumeNumber: "asc" }, { id: "asc" }],
      select: {
        id: true,
        title: true,
        volumeNumber: true,
        coverUrl: true,
        books: { where: VISIBLE_BOOK, select: { userId: true, rating: true, status: true } },
      },
    }),
    viewerId
      ? prisma.book.findMany({
          where: { userId: viewerId, work: { is: { seriesId: id } } },
          select: { id: true, workId: true, status: true },
          orderBy: { updatedAt: "desc" },
        })
      : [],
    viewerId
      ? prisma.series.findFirst({ where: { userId: viewerId, workSeriesId: id }, select: { id: true } })
      : null,
    viewerId
      ? prisma.book.findMany({
          where: {
            ...VISIBLE_BOOK,
            work: { is: { seriesId: id } },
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
        })
      : [],
    getAlsoRead({ kind: "series", id }),
    viewerId
      ? prisma.series.findMany({
          where: { userId: viewerId, type: series.type },
          select: { id: true, name: true, workSeriesId: true },
          orderBy: { name: "asc" },
        })
      : [],
  ]);

  const allBooks = volumes.flatMap((volume) => volume.books);

  if (allBooks.length === 0 && myBooks.length === 0 && !mySeries) return null;

  /* Uma linha por pessoa: as notas dos volumes e os status. */
  const people = new Map<string, { ratings: number[]; statuses: Set<ReadingStatus> }>();

  for (const book of allBooks) {
    if (!book.userId) continue;

    const person = people.get(book.userId) ?? { ratings: [], statuses: new Set<ReadingStatus>() };

    if (book.rating) person.ratings.push(book.rating);
    person.statuses.add(book.status);
    people.set(book.userId, person);
  }

  const personalRatings = [...people.values()].flatMap((person) => {
    const value = mean(person.ratings);
    return value === null ? [] : [value];
  });

  const mine = new Map<number, { id: number; status: ReadingStatus }>();

  for (const book of myBooks) {
    if (book.workId && !mine.has(book.workId)) mine.set(book.workId, { id: book.id, status: book.status });
  }

  /* Uma linha por pessoa seguida: quantos volumes leu e a nota média dela. */
  const followed = new Map<string, { reader: Omit<FollowedReader, "status" | "rating">; read: number; ratings: number[] }>();

  for (const book of followedBooks) {
    if (!book.user) continue;

    const entry = followed.get(book.user.id) ?? {
      reader: {
        name: book.user.name,
        username: book.user.displayUsername ?? book.user.username!,
        avatar: getAvatar(book.user),
      },
      read: 0,
      ratings: [],
    };

    if (book.status === ReadingStatus.READ) entry.read += 1;
    if (book.rating) entry.ratings.push(book.rating);
    followed.set(book.user.id, entry);
  }

  return {
    ...series,
    readers: people.size,
    average: mean(personalRatings),
    raters: personalRatings.length,
    ratings: [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: personalRatings.filter((value) => Math.round(value) === stars).length,
    })),
    readingNow: [...people.values()].filter((person) => person.statuses.has(ReadingStatus.READING)).length,
    wanting: [...people.values()].filter((person) => person.statuses.has(ReadingStatus.WANT_TO_READ)).length,
    volumes: volumes.map((volume) => {
      const ratings = volume.books.flatMap((book) => (book.rating ? [book.rating] : []));

      return {
        id: volume.id,
        volumeNumber: volume.volumeNumber,
        title: volume.title,
        coverUrl: volume.coverUrl,
        readers: new Set(volume.books.map((book) => book.userId)).size,
        average: mean(ratings),
        mine: mine.get(volume.id) ?? null,
      };
    }),
    mine: mySeries,
    myTypeSeries: myTypeSeries.map((item) => ({ id: item.id, name: item.name, linked: item.workSeriesId === id })),
    followed: [...followed.values()].map(({ reader, read, ratings }) => {
      const average = mean(ratings);

      return {
        ...reader,
        status: read > 0 ? plural(read, "volume lido", "volumes lidos") : "Na estante",
        rating: average === null ? null : Math.round(average),
      };
    }),
    alsoRead,
  };
}
