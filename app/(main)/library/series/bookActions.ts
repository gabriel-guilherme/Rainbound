"use server";

import { revalidatePath } from "next/cache";

import { getApprovedUserId } from "@/lib/auth/session";
import { checkSeriesSlot, isTakenVolumeError, listSeriesCandidates, listSeriesSlots, TAKEN_VOLUME_ERROR } from "@/lib/series/server";
import { formatVolumeNumber, MAX_VOLUMES_PER_BATCH, parseVolumeNumber } from "@/lib/series/rules";
import { prisma } from "@/lib/services/prisma";
import { linkBookToWork, syncUserWorks } from "@/lib/works/link";
import { revalidateLibrary } from "@/lib/series/revalidate";

/*
 * Livros e séries: listar as séries e os livros candidatos, pôr livros
 * numa série e tirar (BookSeriesField, AddFromShelfDialog, Explorar).
 */

export async function listMySeriesSlots() {
  const userId = await getApprovedUserId();

  return listSeriesSlots(userId);
}

export async function listMySeriesCandidates(seriesId: number) {
  const userId = await getApprovedUserId();

  return (await listSeriesCandidates(userId, seriesId)) ?? [];
}

/*
 * "Adicionar volumes" na página da série: põe de uma vez livros que a pessoa já
 * tem, cada um no volume escolhido. Só livros fora de série; os números
 * não podem repetir nem estar ocupados. Tudo ou nada.
 */
export async function addBooksToSeries(seriesId: number, entries: { bookId: number; volume: unknown }[]) {
  const userId = await getApprovedUserId();

  const series = Number.isSafeInteger(seriesId)
    ? await prisma.series.findFirst({
        where: { id: seriesId, userId },
        select: { id: true, type: true, books: { select: { volumeNumber: true } } },
      })
    : null;

  if (!series) return { error: "Série não encontrada." };
  if (entries.length === 0) return { error: "Escolha pelo menos um livro." };
  if (entries.length > MAX_VOLUMES_PER_BATCH) {
    return { error: `Dá para adicionar até ${MAX_VOLUMES_PER_BATCH} livros de uma vez.` };
  }

  const taken = new Set(series.books.map((book) => book.volumeNumber));
  const parsed: { bookId: number; volumeNumber: number }[] = [];

  for (const entry of entries) {
    const volumeNumber = parseVolumeNumber(entry.volume);

    if (volumeNumber === null) return { error: "Todo livro escolhido precisa de um número de volume." };
    if (taken.has(volumeNumber)) return { error: `O volume ${formatVolumeNumber(volumeNumber)} já está ocupado.` };

    taken.add(volumeNumber);
    parsed.push({ bookId: Number(entry.bookId), volumeNumber });
  }

  const ownBooks = await prisma.book.count({
    where: { id: { in: parsed.map((entry) => entry.bookId) }, userId, seriesId: null },
  });

  if (ownBooks !== new Set(parsed.map((entry) => entry.bookId)).size || ownBooks !== parsed.length) {
    return { error: "Algum desses livros não está mais disponível. Abra a janela de novo." };
  }

  try {
    await prisma.$transaction(
      parsed.map((entry) =>
        prisma.book.update({
          where: { id: entry.bookId },
          data: { seriesId: series.id, volumeNumber: entry.volumeNumber, type: series.type },
        }),
      ),
    );
  } catch (error) {
    if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };
    throw error;
  }

  await syncUserWorks(userId);
  revalidateLibrary(series.id);

  return {};
}

/*
 * Põe o livro numa série, no volume escolhido (o livro passa a ter o tipo
 * da série), ou tira da série com `seriesId` null.
 */
export async function setBookSeries(bookId: number, seriesId: number | null, volume: unknown) {
  const userId = await getApprovedUserId();

  const book = Number.isSafeInteger(bookId)
    ? await prisma.book.findFirst({ where: { id: bookId, userId }, select: { id: true, seriesId: true } })
    : null;

  if (!book) return { error: "Livro não encontrado." };

  if (seriesId === null) {
    await prisma.book.update({ where: { id: book.id }, data: { seriesId: null, volumeNumber: null } });
    /* Fora da série, deixa de contar nela: liga a uma obra solta pelo título. */
    await linkBookToWork(book.id, { leftSeries: true });
  } else {
    const volumeNumber = parseVolumeNumber(volume);

    if (volumeNumber === null) return { error: "Escolha o número do volume." };

    const checked = await checkSeriesSlot(userId, seriesId, volumeNumber, book.id);

    if ("error" in checked) return { error: checked.error };

    try {
      await prisma.book.update({
        where: { id: book.id },
        data: { seriesId, volumeNumber, type: checked.series.type },
      });
    } catch (error) {
      if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };
      throw error;
    }
  }

  await syncUserWorks(userId);
  revalidateLibrary(seriesId ?? undefined);
  if (book.seriesId && book.seriesId !== seriesId) revalidatePath(`/library/series/${book.seriesId}`);
  revalidatePath(`/library/${book.id}`);

  return {};
}
