import { NotFoundError, RuleError } from "../../common/errors";

import { prisma } from "@rainbound/db";
import {
  bookmarkSelect,
  isBookmarkId,
  isOwnBook,
  parseBookmarkName,
  parseReadingProgress,
  saveReadingProgress,
  setReadingProgress,
  updateStatusFromProgress,
} from "./progress";
import { getBookFileUrl } from "../../books/server/utils";
import { getUserPreferences } from "../../preferences/server/preferences";
import { getStreakSummary } from "../../streak/server/streak";

type ProgressData = {
  currentPosition: number;
  totalPositions: number;
  percentage: number;
  locator?: string | null;
};

/* Todo caso de uso do leitor: o livro precisa ser de quem pede. */
async function assertOwnBook(userId: string, bookId: number) {

  if (!(await isOwnBook(bookId, userId))) {
    throw new NotFoundError("Livro não encontrado.");
  }
}

async function parseOrThrow(userId: string, bookId: number, data: ProgressData) {
  const parsed = parseReadingProgress(bookId, data);

  if (!parsed) {
    throw new RuleError("Progresso de leitura inválido.");
  }

  await assertOwnBook(userId, parsed.bookId);

  return parsed;
}

/* Marcadores apontam para um lugar: sem locator não há para onde ir. */
async function parsePositionOrThrow(userId: string, bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(userId, bookId, data);
  const { locator } = parsed.progress;

  if (!locator) {
    throw new RuleError("Posição do marcador inválida.");
  }

  return { ...parsed, progress: { ...parsed.progress, locator } };
}

/*
 * Salvamento automático do leitor: só avança (ver saveReadingProgress).
 * Quando avança, ajusta o status ("Lendo" no começo, "Lido" no fim).
 */
export async function saveBookProgress(userId: string, bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(userId, bookId, data);

  const saved = await saveReadingProgress(parsed.bookId, parsed.progress);

  if (saved) await updateStatusFromProgress(parsed.bookId, parsed.progress.percentage);

  return saved;
}

/*
 * "Salvar aqui" no marcador padrão: grava a posição atual mesmo que seja
 * anterior à salva.
 */
export async function setBookProgress(userId: string, bookId: number, data: ProgressData) {
  const parsed = await parseOrThrow(userId, bookId, data);

  await setReadingProgress(parsed.bookId, parsed.progress);
  await updateStatusFromProgress(parsed.bookId, parsed.progress.percentage);
}

export async function createBookmark(
  userId: string,
  bookId: number,
  name: string,
  data: ProgressData,
) {
  const parsedName = parseBookmarkName(name);

  if (!parsedName) {
    throw new RuleError("Nome do marcador inválido.");
  }

  const parsed = await parsePositionOrThrow(userId, bookId, data);

  const bookmark = await prisma.bookmark.create({
    data: { bookId: parsed.bookId, name: parsedName, ...parsed.progress },
    select: bookmarkSelect,
  });

  return bookmark;
}

export async function renameBookmark(
  userId: string,
  bookId: number,
  bookmarkId: number,
  name: string,
) {
  if (!isBookmarkId(bookmarkId) || !isBookmarkId(bookId)) {
    throw new RuleError("Marcador inválido.");
  }

  const parsedName = parseBookmarkName(name);

  if (!parsedName) {
    throw new RuleError("Nome do marcador inválido.");
  }

  await assertOwnBook(userId, bookId);

  /* `bookId` no filtro: o marcador precisa ser deste livro. */
  const bookmark = await prisma.bookmark.update({
    where: { id: bookmarkId, bookId },
    data: { name: parsedName },
    select: bookmarkSelect,
  });

  return bookmark;
}

export async function deleteBookmark(userId: string, bookId: number, bookmarkId: number) {
  if (!isBookmarkId(bookmarkId) || !isBookmarkId(bookId)) {
    throw new RuleError("Marcador inválido.");
  }

  await assertOwnBook(userId, bookId);

  await prisma.bookmark.deleteMany({ where: { id: bookmarkId, bookId } });
}

/*
 * Tudo o que o leitor offline precisa de um livro (botão "Baixar para ler
 * offline"): dados, URL do arquivo, progresso, marcadores, configurações
 * do leitor e a sequência de agora. O navegador baixa o arquivo e guarda
 * no aparelho (apps/web/lib/offline/books.ts, tipo OfflineBookPackage).
 */
export async function getOfflineBookPackage(userId: string, bookId: number, timeZone: string) {
  if (!isBookmarkId(bookId)) {
    throw new NotFoundError("Livro não encontrado.");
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
    throw new NotFoundError("Livro não encontrado.");
  }

  const [fileUrl, preferences, streak] = await Promise.all([
    getBookFileUrl(book.filePath),
    getUserPreferences(userId),
    getStreakSummary(userId, timeZone),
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
