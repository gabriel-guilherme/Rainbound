import { prisma } from "@rainbound/db";

import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Adicionados recentemente": os últimos livros cadastrados. */
export async function loadRecentlyAddedData({ variant, owner, isOwner }: WidgetDataProps) {
  const books = await prisma.book.findMany({
    where: { userId: owner.id, ...visibleBooks(isOwner) },
    orderBy: { createdAt: "desc" },
    take: variant === "wide" ? 10 : 5,
    include: spineBookInclude,
  });

  return { recentlyAdded: books.map((book) => ({ ...toSpineBook(book), createdAt: book.createdAt })) };
}
