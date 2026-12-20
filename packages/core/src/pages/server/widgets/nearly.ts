import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* A partir de quanto o livro está "quase no fim". */
const NEARLY_FROM_PERCENT = 70;

/* "Quase lá": livros em leitura perto do fim. */
export async function loadNearlyData({ variant, owner, isOwner }: WidgetDataProps) {
  const books = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      status: ReadingStatus.READING,
      progress: { is: { percentage: { gte: NEARLY_FROM_PERCENT, lt: 100 } } },
    },
    orderBy: { progress: { percentage: "desc" } },
    take: variant === "wide" ? 12 : 5,
    include: spineBookInclude,
  });

  return { nearly: books.map(toSpineBook) };
}
