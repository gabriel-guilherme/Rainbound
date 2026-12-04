"use server";

import { getApprovedUserId } from "@/lib/auth/session";
import { MAX_PAGE_COUNT } from "@/lib/books/labels";
import { findOwnBook, revalidateBook } from "@/lib/books/own";
import {
  chapterProgress,
  parseChapter,
  parseReleaseStatus,
  parseWeekday,
  tracksChapters,
} from "@/lib/chapters/rules";
import { parseManualProgress, statusChangeForProgress, type ManualProgressEntry } from "@/lib/reading/progress";
import { prisma } from "@/lib/services/prisma";

/*
 * Registro de leitura na página do livro: páginas lidas fora do site e,
 * no modo capítulo, o capítulo em que a pessoa parou e a publicação.
 */

/*
 * Registro manual de leitura (livro lido fora do site, ex.: físico ou
 * Kindle). Grava o valor informado mesmo que seja menor que o salvo
 * (a pessoa pode corrigir) e ajusta o status como o leitor do site
 * (ver `statusChangeForProgress`).
 */
export async function logReadingProgress(id: number, entry: ManualProgressEntry) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  const progress = parseManualProgress(entry, book.pageCount, MAX_PAGE_COUNT);

  if (!progress) {
    throw new Error("Progresso inválido.");
  }

  const { pageCount, ...readingProgress } = progress;

  const data: Parameters<typeof prisma.book.update>[0]["data"] = {
    pageCount,
    ...statusChangeForProgress(book, progress.percentage),
  };

  await prisma.$transaction([
    prisma.book.update({ where: { id: book.id }, data }),
    prisma.readingProgress.upsert({
      where: { bookId: book.id },
      create: { bookId: book.id, ...readingProgress },
      update: readingProgress,
    }),
  ]);

  revalidateBook(book.id);
}

/*
 * Modo capítulo: "parei no capítulo N". Grava no progresso como
 * `manual-chapter:N` e ajusta o status como o registro por página (só uma
 * obra completa lida até o último capítulo vira "Lido").
 */
export async function logChapterProgress(id: number, chapterRaw: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);
  const chapter = parseChapter(chapterRaw);

  if (!tracksChapters(book) || chapter === null) {
    throw new Error("Capítulo inválido.");
  }

  const progress = chapterProgress(chapter, book);

  await prisma.$transaction([
    prisma.book.update({
      where: { id: book.id },
      /* Sem o último lançado anotado a % fica 0: ter lido algum capítulo já é "Lendo". */
      data: statusChangeForProgress(book, chapter > 0 ? Math.max(progress.percentage, 0.1) : 0) ?? {},
    }),
    prisma.readingProgress.upsert({
      where: { bookId: book.id },
      create: { bookId: book.id, ...progress },
      update: progress,
    }),
  ]);

  revalidateBook(book.id);
}

/*
 * Quadro "Publicação" do modo capítulo: situação, dia de lançamento e
 * último capítulo lançado. Anotar o último guarda a data, base da
 * estimativa dos novos (ver `estimateLatestChapter`).
 */
export async function updateChapterRelease(
  id: number,
  release: { releaseStatus: unknown; releaseWeekday: unknown; latestChapter: unknown },
) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (!tracksChapters(book)) {
    throw new Error("Este livro não está no modo capítulo.");
  }

  const latestChapter = parseChapter(release.latestChapter);

  if (release.latestChapter !== "" && release.latestChapter !== null && latestChapter === null) {
    throw new Error("Capítulo inválido.");
  }

  await prisma.book.update({
    where: { id: book.id },
    data: {
      releaseStatus: parseReleaseStatus(release.releaseStatus),
      releaseWeekday: parseWeekday(release.releaseWeekday),
      latestChapter,
      latestChapterAt:
        latestChapter === null
          ? null
          : latestChapter === book.latestChapter && book.latestChapterAt
            ? book.latestChapterAt
            : new Date(),
    },
  });

  revalidateBook(book.id);
}
