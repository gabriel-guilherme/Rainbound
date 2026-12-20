import { prisma } from "@rainbound/db";

import { FEATURED_NOTES_ORDER, MAX_FEATURED_NOTES } from "../../../books/featuredNotes";
import { visibleBooks } from "../../../books/privacy";
import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Anotações em destaque": as escolhidas pela pessoa, na ordem dela. */
export async function loadFeaturedNotesData({ owner, isOwner }: WidgetDataProps) {
  const rows = await prisma.bookNote.findMany({
    where: {
      featuredPosition: { not: null },
      book: { userId: owner.id, ...visibleBooks(isOwner) },
    },
    orderBy: FEATURED_NOTES_ORDER,
    take: MAX_FEATURED_NOTES,
    select: { id: true, text: true, location: true, book: { include: spineBookInclude } },
  });

  return { notes: rows.map((row) => ({ ...row, book: toSpineBook(row.book) })) };
}
