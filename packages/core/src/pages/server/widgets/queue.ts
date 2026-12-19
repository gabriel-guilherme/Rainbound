import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Fila": livros em "Quero ler", do mais antigo na fila para o mais novo. */
export async function loadQueueData({ owner, isOwner }: WidgetDataProps) {
  const where = { userId: owner.id, ...visibleBooks(isOwner), status: ReadingStatus.WANT_TO_READ };

  const [books, total] = await Promise.all([
    prisma.book.findMany({ where, orderBy: { createdAt: "asc" }, take: 16, include: spineBookInclude }),
    prisma.book.count({ where }),
  ]);

  return { queue: books.map((book) => ({ ...toSpineBook(book), description: book.description })), total };
}
