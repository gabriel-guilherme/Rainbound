import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { NotFoundError } from "../../common/errors";
import { getBatchNavigation, getNextVolume } from "../../series/server/series";
import { getBookShelfIds, getUserShelves } from "../../shelves/server/shelves";

type BatchQuery = Parameters<typeof getBatchNavigation>[2];

/*
 * Página do livro na estante: o livro (progresso, série e notas), as
 * prateleiras, a edição em sequência do lote (?lote=) e o próximo volume
 * da série depois de terminar. Livro de outra pessoa: NotFoundError.
 */
export async function getBookPage(userId: string, id: number, batch: BatchQuery | null) {
  const [book, shelves, bookShelfIds, batchNav] = await Promise.all([
    prisma.book.findFirst({
      where: { id, userId },
      include: {
        progress: true,
        series: { select: { id: true, name: true, spineColor: true } },
        notes: {
          select: { id: true, text: true, location: true, featuredPosition: true, createdAt: true, updatedAt: true },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    getUserShelves(userId),
    getBookShelfIds(userId, id),
    batch?.lote ? getBatchNavigation(userId, id, batch) : null,
  ]);

  if (!book) throw new NotFoundError("Livro não encontrado.");

  const nextVolume =
    book.status === ReadingStatus.READ && book.seriesId ? await getNextVolume(userId, book.id) : null;

  return { book, shelves, bookShelfIds, batchNav, nextVolume };
}
