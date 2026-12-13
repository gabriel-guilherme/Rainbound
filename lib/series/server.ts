import { ReadingStatus } from "@/generated/prisma/enums";
import { sharesCreator } from "@/lib/books/creators";
import { toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";

import { batchEditHref, decodeBatchVolumes, encodeBatchVolumes, volumeRange } from "./batch";
import { guessVolumeFromTitle, titleMatchesSeries } from "./match";
import { MAX_VOLUMES_PER_BATCH, missingVolumes, pickNextVolume } from "./rules";

export const TAKEN_VOLUME_ERROR = "Esse volume já está ocupado na série.";

/*
 * O banco recusou por volume repetido (`@@unique([seriesId, volumeNumber])`):
 * acontece quando duas abas salvam o mesmo volume ao mesmo tempo, depois
 * de o `checkSeriesSlot` ter deixado as duas passarem.
 */
export function isTakenVolumeError(error: unknown) {
  return (error as { code?: unknown } | null)?.code === "P2002";
}

/* Série da pessoa com os volumes em ordem e o resumo da leitura. Null se não é dela. */
export async function getSeriesForOwner(userId: string, seriesId: number) {
  if (!Number.isSafeInteger(seriesId) || seriesId <= 0) return null;

  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    include: {
      books: {
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        include: { progress: true },
      },
    },
  });

  if (!series) return null;

  const volumes = series.books.map((book) => toSpineBook({ ...book, series }));
  const numbers = series.books.flatMap((book) => (book.volumeNumber === null ? [] : [book.volumeNumber]));
  const count = (status: ReadingStatus) => volumes.filter((book) => book.status === status).length;

  /* Próximo para ler: o que está em leitura ou, sem ele, o primeiro não lido. */
  const next =
    volumes.find((book) => book.status === ReadingStatus.READING) ??
    volumes.find((book) => book.status === ReadingStatus.WANT_TO_READ) ??
    null;

  return {
    id: series.id,
    name: series.name,
    creator: series.creator,
    type: series.type,
    totalVolumes: series.totalVolumes,
    spineColor: series.spineColor,
    volumes,
    read: count(ReadingStatus.READ),
    reading: count(ReadingStatus.READING),
    missing: missingVolumes(numbers, series.totalVolumes, series.knownVolumes),
    next,
    coverTargets: series.books.flatMap((book) =>
      book.volumeNumber === null || book.coverPublicId
        ? []
        : [{ bookId: book.id, volumeNumber: book.volumeNumber, coverUrl: book.coverUrl }],
    ),
  };
}

/* Dados da série para o formulário "Adicionar volumes" (nome fixo, próximo número). */
export async function getSeriesForBatch(userId: string, seriesId: number) {
  if (!Number.isSafeInteger(seriesId) || seriesId <= 0) return null;

  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    include: { books: { select: { volumeNumber: true, coverUrl: true, coverPublicId: true } } },
  });

  if (!series) return null;

  const highest = Math.max(0, ...series.books.map((book) => Math.floor(book.volumeNumber ?? 0)));

  /*
   * Capa que os volumes repartem (a do lote, vinda da busca), para os novos
   * poderem usar a mesma. Capas enviadas ficam de fora: são de um livro só
   * e somem do Cloudinary quando ele é apagado.
   */
  const coverCounts = new Map<string, number>();

  for (const book of series.books) {
    if (book.coverUrl && !book.coverPublicId) {
      coverCounts.set(book.coverUrl, (coverCounts.get(book.coverUrl) ?? 0) + 1);
    }
  }

  const sharedCoverUrl = [...coverCounts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return {
    id: series.id,
    name: series.name,
    creator: series.creator,
    type: series.type,
    totalVolumes: series.totalVolumes,
    spineColor: series.spineColor,
    nextVolume: highest + 1,
    sharedCoverUrl,
  };
}

export type SeriesForBatch = NonNullable<Awaited<ReturnType<typeof getSeriesForBatch>>>;

/*
 * Volumes da edição em sequência pela URL: `?volumes=1-3,5-7` (só os
 * criados no lote) ou, nos links antigos, `?de=&ate=` (o intervalo todo).
 */
export function batchVolumesFromQuery(query: { volumes?: unknown; de?: unknown; ate?: unknown }): number[] | null {
  const listed = decodeBatchVolumes(query.volumes);

  if (listed) return listed;

  const from = Number(query.de);
  const to = Number(query.ate);
  const range = volumeRange(Math.ceil(from), Math.floor(to));

  return range.length > 0 && range.length <= MAX_VOLUMES_PER_BATCH ? range : null;
}

/*
 * Posição do livro na edição em sequência (`?lote=&volumes=`): os volumes
 * do lote que ainda estão na série, o anterior e o próximo. Null se não confere.
 */
export async function getBatchNavigation(
  userId: string,
  bookId: number,
  query: { lote?: unknown; volumes?: unknown; de?: unknown; ate?: unknown },
) {
  const seriesId = Number(query.lote);
  const volumes = batchVolumesFromQuery(query);

  if (!Number.isSafeInteger(seriesId) || !volumes) return null;

  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    select: {
      id: true,
      name: true,
      books: {
        where: { volumeNumber: { in: volumes } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true, volumeNumber: true },
      },
    },
  });

  const index = series?.books.findIndex((book) => book.id === bookId) ?? -1;

  if (!series || index < 0) return null;

  const code = encodeBatchVolumes(volumes);
  const link = (book: { id: number; volumeNumber: number | null } | undefined) =>
    book ? { href: batchEditHref(book.id, series.id, code), volumeNumber: book.volumeNumber } : null;

  return {
    bookId,
    seriesId: series.id,
    seriesName: series.name,
    volumes: code,
    volumeNumber: series.books[index].volumeNumber,
    position: index + 1,
    total: series.books.length,
    previous: link(series.books[index - 1]),
    next: link(series.books[index + 1]),
  };
}

export type BatchNavigation = NonNullable<Awaited<ReturnType<typeof getBatchNavigation>>>;

/* Todas as séries da pessoa, com os volumes (para as lombadas) e o resumo. */
export async function listUserSeries(userId: string) {
  const series = await prisma.series.findMany({
    where: { userId },
    include: {
      books: {
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        include: { progress: true },
      },
    },
  });

  return series
    .map((item) => {
      const volumes = item.books.map((book) => toSpineBook({ ...book, series: item }));

      return {
        id: item.id,
        name: item.name,
        creator: item.creator,
        type: item.type,
        totalVolumes: item.totalVolumes,
        volumes,
        read: volumes.filter((book) => book.status === ReadingStatus.READ).length,
        reading: volumes.filter((book) => book.status === ReadingStatus.READING).length,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true }));
}

export function countUserSeries(userId: string) {
  return prisma.series.count({ where: { userId } });
}

/* Séries da pessoa com os números já ocupados (seletor de série do livro). */
export async function listSeriesSlots(userId: string) {
  const series = await prisma.series.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      creator: true,
      type: true,
      totalVolumes: true,
      books: { select: { id: true, volumeNumber: true, title: true } },
    },
  });

  return series
    .map((item) => ({
      id: item.id,
      name: item.name,
      creator: item.creator,
      type: item.type,
      totalVolumes: item.totalVolumes,
      taken: item.books.flatMap((book) =>
        book.volumeNumber === null ? [] : [{ bookId: book.id, volume: book.volumeNumber, title: book.title }],
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base", numeric: true }));
}

export type SeriesSlots = Awaited<ReturnType<typeof listSeriesSlots>>[number];

/*
 * Confere a série e o número escolhidos para um livro: a série é da
 * pessoa e o número está livre (o próprio livro pode manter o seu).
 */
export async function checkSeriesSlot(
  userId: string,
  seriesId: number,
  volumeNumber: number | null,
  bookId?: number,
) {
  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    select: { id: true, type: true },
  });

  if (!series) return { error: "Série não encontrada." } as const;

  if (volumeNumber !== null) {
    const taken = await prisma.book.findFirst({
      where: { seriesId, volumeNumber, ...(bookId ? { id: { not: bookId } } : {}) },
      select: { id: true },
    });

    if (taken) return { error: TAKEN_VOLUME_ERROR } as const;
  }

  return { series } as const;
}

const CANDIDATES_MAX = 500;

/*
 * Livros da pessoa fora de série que podem entrar nesta: primeiro os que
 * têm o nome da série no título, depois os do mesmo autor, depois o resto.
 * Cada um vem com o volume sugerido pelo título (`guess`).
 */
export async function listSeriesCandidates(userId: string, seriesId: number) {
  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    select: { name: true, creator: true },
  });

  if (!series) return null;

  const books = await prisma.book.findMany({
    where: { userId, seriesId: null },
    select: { id: true, title: true, creator: true, coverUrl: true, type: true },
    orderBy: { title: "asc" },
    take: CANDIDATES_MAX,
  });

  const rank = (book: (typeof books)[number]) => {
    if (titleMatchesSeries(book.title, series.name)) return 0;
    if (sharesCreator(series.creator, book.creator)) return 1;
    return 2;
  };

  return books
    .map((book) => ({
      ...book,
      match: rank(book),
      guess: guessVolumeFromTitle(book.title, series.name),
    }))
    .sort((a, b) => a.match - b.match);
}

export type SeriesCandidate = NonNullable<Awaited<ReturnType<typeof listSeriesCandidates>>>[number];

/*
 * Próximo volume depois deste livro (leitor ao terminar, aba Leitura de um
 * livro lido). Null se o livro não está numa série ou não tem número.
 */
export async function getNextVolume(userId: string, bookId: number) {
  const book = await prisma.book.findFirst({
    where: { id: bookId, userId },
    select: {
      volumeNumber: true,
      series: {
        select: {
          id: true,
          name: true,
          totalVolumes: true,
          knownVolumes: true,
          books: {
            where: { id: { not: bookId } },
            select: { id: true, title: true, coverUrl: true, filePath: true, status: true, volumeNumber: true },
          },
        },
      },
    },
  });

  if (!book?.series || book.volumeNumber === null) return null;

  const { series } = book;
  const choice = pickNextVolume(book.volumeNumber, series.books, series.totalVolumes, series.knownVolumes);

  return {
    series: { id: series.id, name: series.name },
    volumeNumber: book.volumeNumber,
    choice:
      choice.kind === "book"
        ? {
            kind: "book" as const,
            volumeNumber: choice.volumeNumber,
            book: {
              id: choice.book.id,
              title: choice.book.title,
              coverUrl: choice.book.coverUrl,
              hasFile: Boolean(choice.book.filePath),
            },
          }
        : choice,
  };
}

export type NextVolume = NonNullable<Awaited<ReturnType<typeof getNextVolume>>>;
