import { prisma } from "@rainbound/db";

import { spineBookInclude, toSpineBook } from "../../../books/spine";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Anotações recentes": as últimas notas da pessoa, com o livro. Só para o dono. */
export async function loadRecentNotesData({ owner, isOwner }: WidgetDataProps) {
  if (!isOwner) return { notes: [] };

  const rows = await prisma.bookNote.findMany({
    where: { book: { userId: owner.id } },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      text: true,
      location: true,
      createdAt: true,
      book: { include: spineBookInclude },
    },
  });

  return { notes: rows.map((row) => ({ ...row, book: toSpineBook(row.book) })) };
}
