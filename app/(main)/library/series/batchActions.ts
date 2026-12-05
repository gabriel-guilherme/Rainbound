"use server";

import { redirect } from "next/navigation";

import { getApprovedUserId } from "@/lib/auth/session";
import { allowedCoverUrl } from "@/lib/books/covers";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "@/lib/books/upload";
import { batchEditHref, MAX_VOLUMES_PER_BATCH } from "@/lib/series/rules";
import { prisma } from "@/lib/services/prisma";
import { refreshWorks, syncUserWorks } from "@/lib/works/link";
import { revalidateLibrary } from "@/lib/series/revalidate";

/*
 * Edição em sequência do cadastro em lote e capas dos volumes: pular um
 * volume, trocar pelo livro da estante e aplicar as capas do catálogo.
 */

/*
 * "Pular" na edição em sequência do lote: tira o volume da estante (o
 * espaço dele na série fica vazio) e segue para o próximo do intervalo,
 * ou para a página da série se era o último.
 */
export async function skipBatchVolume(formData: FormData) {
  const userId = await getApprovedUserId();
  const bookId = Number(formData.get("bookId"));
  const seriesId = Number(formData.get("seriesId"));
  const from = Number(formData.get("from"));
  const to = Number(formData.get("to"));

  if (!Number.isSafeInteger(bookId) || !Number.isSafeInteger(seriesId)) redirect("/library");

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId, seriesId },
    select: { id: true, volumeNumber: true, filePath: true, coverPublicId: true, workId: true },
  });

  if (!book) redirect(`/library/series/${seriesId}`);

  const next = Number.isFinite(from) && Number.isFinite(to) && book.volumeNumber != null
    ? await prisma.book.findFirst({
        where: { userId, seriesId, volumeNumber: { gt: book.volumeNumber, lte: to } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      })
    : null;

  await prisma.book.delete({ where: { id: book.id } });
  await refreshWorks([book.workId]);

  /* O banco já não aponta para eles; falha ao apagar só vai para o log. */
  await cleanupStorage([
    ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
    ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
  ]);

  revalidateLibrary(seriesId);
  redirect(next ? batchEditHref(next.id, seriesId, from, to) : `/library/series/${seriesId}`);
}

/*
 * "Da estante" na edição em sequência do lote: um livro que a pessoa já
 * tem (fora de série) ocupa o espaço do volume criado pelo lote, que sai.
 * Depois segue para o próximo volume do intervalo, como o "Pular".
 */
export async function replaceBatchVolume(
  batch: { bookId: number; seriesId: number; from: number; to: number },
  pickedId: number,
) {
  const userId = await getApprovedUserId();
  const { seriesId, from, to } = batch;

  const [placeholder, picked, series] = await Promise.all([
    prisma.book.findFirst({
      where: { id: batch.bookId, userId, seriesId },
      select: { id: true, volumeNumber: true, filePath: true, coverPublicId: true, workId: true },
    }),
    prisma.book.findFirst({ where: { id: pickedId, userId, seriesId: null }, select: { id: true } }),
    prisma.series.findFirst({ where: { id: seriesId, userId }, select: { type: true } }),
  ]);

  if (!placeholder || placeholder.volumeNumber === null || !series) return { error: "Esse volume não está mais na série." };
  if (!picked) return { error: "Esse livro não está mais disponível. Abra a janela de novo." };

  const volumeNumber = placeholder.volumeNumber;

  /* Na ordem: o volume do lote sai antes, para o número ficar livre. */
  await prisma.$transaction([
    prisma.book.delete({ where: { id: placeholder.id } }),
    prisma.book.update({ where: { id: picked.id }, data: { seriesId, volumeNumber, type: series.type } }),
  ]);

  await cleanupStorage([
    ...(placeholder.filePath ? [deleteBookFile(placeholder.filePath)] : []),
    ...(placeholder.coverPublicId ? [deleteBookCover(placeholder.coverPublicId)] : []),
  ]);
  await syncUserWorks(userId);
  await refreshWorks([placeholder.workId]);

  const next = Number.isFinite(to)
    ? await prisma.book.findFirst({
        where: { userId, seriesId, volumeNumber: { gt: volumeNumber, lte: to } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      })
    : null;

  revalidateLibrary(seriesId);
  redirect(next ? batchEditHref(next.id, seriesId, from, to) : `/library/series/${seriesId}`);
}

/*
 * "Buscar capas" da página da série: põe a capa achada em cada volume
 * escolhido. Só volumes da série sem capa enviada (essa é da pessoa e
 * mora no Cloudinary); tudo ou nada.
 */
export async function setVolumeCovers(
  seriesId: number,
  entries: { bookId: number; coverUrl: string }[],
): Promise<{ error?: string }> {
  const userId = await getApprovedUserId();

  if (!Number.isSafeInteger(seriesId)) return { error: "Série não encontrada." };
  if (entries.length === 0) return { error: "Escolha pelo menos uma capa." };
  if (entries.length > MAX_VOLUMES_PER_BATCH * 10) return { error: "Capas demais de uma vez." };

  const parsed = entries.map((entry) => ({ bookId: Number(entry.bookId), coverUrl: allowedCoverUrl(entry.coverUrl) }));

  if (parsed.some((entry) => !Number.isSafeInteger(entry.bookId) || !entry.coverUrl)) {
    return { error: "Alguma capa não é válida." };
  }

  const ids = [...new Set(parsed.map((entry) => entry.bookId))];
  const allowed = await prisma.book.count({
    where: { id: { in: ids }, userId, seriesId, coverPublicId: null },
  });

  if (allowed !== ids.length || ids.length !== parsed.length) {
    return { error: "Algum volume mudou. Abra a janela de novo." };
  }

  const books = await prisma.$transaction(
    parsed.map((entry) =>
      prisma.book.update({ where: { id: entry.bookId }, data: { coverUrl: entry.coverUrl }, select: { workId: true } }),
    ),
  );

  await refreshWorks(books.map((book) => book.workId));
  revalidateLibrary(seriesId);

  return {};
}
