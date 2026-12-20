import { prisma } from "@rainbound/db";

import { MAX_RATING } from "../../../books/labels";
import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

export type RatedBook = SpineBook & { rating: number };

/* "Favoritos": as notas mais altas e como as estrelas se dividem. */
export async function loadFavoritesData({ variant, owner, isOwner }: WidgetDataProps) {
  const where = { userId: owner.id, rating: { not: null }, ...visibleBooks(isOwner) };

  const [books, groups] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: [{ rating: "desc" }, { finishedAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
      take: variant === "wide" ? 30 : 20,
      include: spineBookInclude,
    }),
    prisma.book.groupBy({ by: ["rating"], where, _count: { _all: true } }),
  ]);

  const favorites: RatedBook[] = books.map((book) => ({ ...toSpineBook(book), rating: book.rating ?? 0 }));
  const counts = Array.from({ length: MAX_RATING }, (_, index) => {
    const stars = MAX_RATING - index;

    return { stars, count: groups.find((group) => group.rating === stars)?._count._all ?? 0 };
  });

  return { favorites, counts };
}
