import { ReadingStatus } from "@/generated/prisma/enums";
import { toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";

import { batchEditHref, missingVolumes } from "./rules";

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

  const volumes = series.books.map(toSpineBook);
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
    volumes,
    read: count(ReadingStatus.READ),
    reading: count(ReadingStatus.READING),
    missing: missingVolumes(numbers, series.totalVolumes),
    next,
  };
}

/* Dados da série para o formulário "Adicionar volumes" (nome fixo, próximo número). */
export async function getSeriesForBatch(userId: string, seriesId: number) {
  if (!Number.isSafeInteger(seriesId) || seriesId <= 0) return null;

  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    include: { books: { select: { volumeNumber: true } } },
  });

  if (!series) return null;

  const highest = Math.max(0, ...series.books.map((book) => Math.floor(book.volumeNumber ?? 0)));

  return {
    id: series.id,
    name: series.name,
    creator: series.creator,
    type: series.type,
    totalVolumes: series.totalVolumes,
    nextVolume: highest + 1,
  };
}

export type SeriesForBatch = NonNullable<Awaited<ReturnType<typeof getSeriesForBatch>>>;

/*
 * Posição do livro na edição em sequência (`?lote=&de=&ate=`): os volumes
 * da série nesse intervalo, o anterior e o próximo. Null se não confere.
 */
export async function getBatchNavigation(
  userId: string,
  bookId: number,
  query: { lote?: unknown; de?: unknown; ate?: unknown },
) {
  const seriesId = Number(query.lote);
  const from = Number(query.de);
  const to = Number(query.ate);

  if (!Number.isSafeInteger(seriesId) || !Number.isFinite(from) || !Number.isFinite(to)) return null;

  const series = await prisma.series.findFirst({
    where: { id: seriesId, userId },
    select: {
      id: true,
      name: true,
      books: {
        where: { volumeNumber: { gte: from, lte: to } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true, volumeNumber: true },
      },
    },
  });

  const index = series?.books.findIndex((book) => book.id === bookId) ?? -1;

  if (!series || index < 0) return null;

  const link = (book: { id: number; volumeNumber: number | null } | undefined) =>
    book ? { href: batchEditHref(book.id, series.id, from, to), volumeNumber: book.volumeNumber } : null;

  return {
    seriesId: series.id,
    seriesName: series.name,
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
      const volumes = item.books.map(toSpineBook);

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
      type: true,
      totalVolumes: true,
      books: { select: { id: true, volumeNumber: true, title: true } },
    },
  });

  return series
    .map((item) => ({
      id: item.id,
      name: item.name,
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
