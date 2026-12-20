import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

const STALLED_AFTER_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/*
 * "Parados": livros em "Lendo" sem avanço há mais de 30 dias, do parado há
 * mais tempo para o mais recente. O avanço é o último progresso salvo; sem
 * progresso, a última alteração do livro.
 */
export async function loadStalledData({ variant, owner, isOwner }: WidgetDataProps) {
  const now = Date.now();
  const cutoff = new Date(now - STALLED_AFTER_DAYS * DAY_MS);

  const books = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      status: ReadingStatus.READING,
      OR: [
        { progress: { is: { updatedAt: { lt: cutoff } } } },
        { progress: { is: null }, updatedAt: { lt: cutoff } },
      ],
    },
    include: spineBookInclude,
  });

  const stalled = books
    .map((book) => ({
      ...toSpineBook(book),
      days: Math.max(Math.floor((now - (book.progress?.updatedAt ?? book.updatedAt).getTime()) / DAY_MS), 0),
    }))
    .sort((a, b) => b.days - a.days);

  return { shown: stalled.slice(0, variant === "wide" ? 12 : 5) };
}
