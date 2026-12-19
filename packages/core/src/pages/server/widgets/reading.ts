import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Lendo agora": os livros em leitura, do mexido por último. */
export async function loadReadingData({ variant, owner, isOwner }: WidgetDataProps) {
  const books = await prisma.book.findMany({
    where: { userId: owner.id, ...visibleBooks(isOwner), status: ReadingStatus.READING },
    orderBy: { updatedAt: "desc" },
    take: variant === "wide" ? 8 : 5,
    include: spineBookInclude,
  });

  return { currentlyReading: books.map(toSpineBook) };
}
