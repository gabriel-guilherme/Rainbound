"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/services/prisma";
import {
  bookmarkSelect,
  isBookmarkId,
  isOwnBook,
  parseBookmarkName,
  parseReadingProgress,
  saveReadingProgress,
  setReadingProgress,
  updateStatusFromProgress,
} from "@/lib/reading/progress";
import { getApprovedUserId } from "@/lib/auth/session";
import { getBookFileUrl } from "@/lib/books/utils";
import type { OfflineBookPackage } from "@/lib/offline/books";
import { getUserPreferences } from "@/lib/preferences/server";
import { getStreakSummary, getTimeZone } from "@/lib/streak/server";

type ProgressData = {
  currentPosition: number;
  totalPositions: number;
  percentage: number;
  locator?: string | null;
};

/* Toda action do leitor: usuário aprovado e dono do livro. */
async function assertOwnBook(bookId: number) {
  const userId = await getApprovedUserId();

  if (!(await isOwnBook(bookId, userId))) {
    throw new Error("Livro não encontrado.");
  }
}

async function parseOrThrow(bookId: number, data: ProgressData) {
  const parsed = parseReadingProgress(bookId, data);

  if (!parsed) {
    throw new Error("Progresso de leitura inválido.");
  }

  await assertOwnBook(parsed.bookId);

  return parsed;
}

/* Marcadores apontam para um lugar: sem locator não há para onde ir. */
async function parsePositionOrThrow(bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(bookId, data);
  const { locator } = parsed.progress;

  if (!locator) {
    throw new Error("Posição do marcador inválida.");
  }

  return { ...parsed, progress: { ...parsed.progress, locator } };
}

/* Estante, home e página do livro mostram o status. */
function revalidateShelf(bookId: number) {
  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${bookId}`);
}

/*
 * Salvamento automático do leitor: só avança (ver saveReadingProgress).
 * Quando avança, ajusta o status ("Lendo" no começo, "Lido" no fim).
 */
export async function saveBookProgress(bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(bookId, data);

  const saved = await saveReadingProgress(parsed.bookId, parsed.progress);

  if (
    saved &&
    (await updateStatusFromProgress(parsed.bookId, parsed.progress.percentage))
  ) {
    revalidateShelf(parsed.bookId);
  }

  return saved;
}

/*
 * "Salvar aqui" no marcador padrão: grava a posição atual mesmo que seja
 * anterior à salva.
 */
export async function setBookProgress(bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(bookId, data);

  await setReadingProgress(parsed.bookId, parsed.progress);
  await updateStatusFromProgress(parsed.bookId, parsed.progress.percentage);

  revalidateShelf(parsed.bookId);
}

export async function createBookmark(
  bookId: number,
  name: string,
  data: ProgressData,
) {
  const parsedName = parseBookmarkName(name);

  if (!parsedName) {
    throw new Error("Nome do marcador inválido.");
  }

  const parsed = await parsePositionOrThrow(bookId, data);

  const bookmark = await prisma.bookmark.create({
    data: { bookId: parsed.bookId, name: parsedName, ...parsed.progress },
    select: bookmarkSelect,
  });

  revalidatePath(`/read/${parsed.bookId}`);

  return bookmark;
}

/* Troca o nome do marcador (a posição continua a mesma). */
export async function renameBookmark(
  bookId: number,
  bookmarkId: number,
  name: string,
) {
  if (!isBookmarkId(bookmarkId) || !isBookmarkId(bookId)) {
    throw new Error("Marcador inválido.");
  }

  const parsedName = parseBookmarkName(name);

  if (!parsedName) {
    throw new Error("Nome do marcador inválido.");
  }

  await assertOwnBook(bookId);

  /* `bookId` no filtro: o marcador precisa ser deste livro. */
  const bookmark = await prisma.bookmark.update({
    where: { id: bookmarkId, bookId },
    data: { name: parsedName },
    select: bookmarkSelect,
  });

  revalidatePath(`/read/${bookId}`);

  return bookmark;
}

export async function deleteBookmark(bookId: number, bookmarkId: number) {
  if (!isBookmarkId(bookmarkId) || !isBookmarkId(bookId)) {
    throw new Error("Marcador inválido.");
  }

  await assertOwnBook(bookId);

  await prisma.bookmark.deleteMany({ where: { id: bookmarkId, bookId } });

  revalidatePath(`/read/${bookId}`);
}

/*
 * Tudo o que o leitor offline precisa de um livro (botão "Baixar para ler
 * offline"): dados, URL do arquivo, progresso, marcadores, configurações
 * do leitor e a sequência de agora. O navegador baixa o arquivo e guarda
 * no aparelho (lib/offline/books.ts).
 */
export async function getOfflineBookPackage(bookId: number): Promise<OfflineBookPackage> {
  const userId = await getApprovedUserId();

  if (!isBookmarkId(bookId)) {
    throw new Error("Livro não encontrado.");
  }

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId },
    select: {
      id: true,
      title: true,
      format: true,
      type: true,
      filePath: true,
      fileSize: true,
      coverUrl: true,
      progress: {
        select: { currentPosition: true, totalPositions: true, percentage: true, locator: true },
      },
      bookmarks: {
        select: bookmarkSelect,
        orderBy: [{ currentPosition: "asc" }, { id: "asc" }],
      },
    },
  });

  if (!book?.filePath || !book.format) {
    throw new Error("Livro não encontrado.");
  }

  const [fileUrl, preferences, streak] = await Promise.all([
    getBookFileUrl(book.filePath),
    getUserPreferences(userId),
    getStreakSummary(userId, await getTimeZone()),
  ]);

  return {
    id: book.id,
    title: book.title,
    format: book.format,
    type: book.type,
    fileUrl,
    fileSize: book.fileSize,
    coverUrl: book.coverUrl,
    progress: book.progress
      ? {
          currentPosition: book.progress.currentPosition,
          totalPositions: book.progress.totalPositions ?? 0,
          percentage: book.progress.percentage,
          locator: book.progress.locator ?? "",
        }
      : null,
    bookmarks: book.bookmarks,
    preferences: preferences.reader,
    streak,
  };
}
