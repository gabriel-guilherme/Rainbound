import { prisma } from "@rainbound/db";
import { ContentType, ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import type { WidgetDataProps } from "../../../widgets/types";

const TYPES = [ContentType.BOOK, ContentType.COMIC, ContentType.MANGA, ContentType.WEBTOON];

/* "Por tipo": quantos livros, quadrinhos, mangás e webtoons, e quantos lidos. */
export async function loadTypesData({ owner, isOwner }: WidgetDataProps) {
  const groups = await prisma.book.groupBy({
    by: ["type", "status"],
    where: { userId: owner.id, ...visibleBooks(isOwner) },
    _count: { _all: true },
  });

  const stats = TYPES.map((type) => {
    const ofType = groups.filter((group) => group.type === type);

    return {
      type,
      total: ofType.reduce((sum, group) => sum + group._count._all, 0),
      read: ofType.find((group) => group.status === ReadingStatus.READ)?._count._all ?? 0,
    };
  });

  return { stats };
}
