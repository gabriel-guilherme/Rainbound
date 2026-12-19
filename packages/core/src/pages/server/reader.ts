import { prisma } from "@rainbound/db";

import { getBookFileUrl } from "../../books/server/utils";
import { NotFoundError } from "../../common/errors";
import { getUserPreferences } from "../../preferences/server/preferences";
import { bookmarkSelect } from "../../reading/server/progress";
import { getNextVolume } from "../../series/server/series";
import { getStreakSummary } from "../../streak/server/streak";

/*
 * O leitor de um livro: o livro com progresso e marcadores, a URL assinada
 * do arquivo, a sequência, as preferências e o próximo volume da série.
 * Livro de outra pessoa ou sem arquivo (lido fora do site): NotFoundError.
 */
export async function getReaderView(userId: string, id: number, timeZone: string) {
  const book = await prisma.book.findFirst({
    where: { id, userId },
    include: {
      progress: true,
      bookmarks: { select: bookmarkSelect, orderBy: [{ currentPosition: "asc" }, { id: "asc" }] },
    },
  });

  if (!book?.filePath || !book.format) throw new NotFoundError("Livro não encontrado.");

  const [url, streak, preferences, nextVolume] = await Promise.all([
    getBookFileUrl(book.filePath),
    getStreakSummary(userId, timeZone),
    getUserPreferences(userId),
    book.seriesId ? getNextVolume(userId, book.id) : null,
  ]);

  return { book: { ...book, format: book.format }, url, streak, preferences, nextVolume };
}
