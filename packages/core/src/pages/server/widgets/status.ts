import { prisma } from "@rainbound/db";
import type { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { statusOptions } from "../../../books/labels";
import type { WidgetDataProps } from "../../../widgets/types";

/* "Na estante": quantos livros em cada status (uma consulta agrupada). */
export async function loadBookStatusData({ owner, isOwner }: WidgetDataProps) {
  const groups = await prisma.book.groupBy({
    by: ["status"],
    where: { userId: owner.id, ...visibleBooks(isOwner) },
    _count: { _all: true },
  });

  const countByStatus = (status: ReadingStatus) =>
    groups.find((group) => group.status === status)?._count._all ?? 0;

  const total = groups.reduce((sum, group) => sum + group._count._all, 0);
  const stats = statusOptions.map((status) => ({ status, count: countByStatus(status) }));

  return { total, stats };
}
