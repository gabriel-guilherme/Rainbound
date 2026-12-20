import { prisma } from "@rainbound/db";

import { toSpineBook, type SpineBook } from "../../../books/spine";
import { missingVolumes } from "../../../series/rules";
import type { WidgetDataProps } from "../../../widgets/types";

export type MissingItem = {
  id: number;
  name: string;
  missing: number[];
  /* Volumes na estante e buracos, em ordem (versão lombada). */
  slots: ({ kind: "book"; book: SpineBook } | { kind: "gap"; volume: number })[];
  coverUrl: string | null;
};

function slotNumber(slot: MissingItem["slots"][number]) {
  return slot.kind === "gap" ? slot.volume : (slot.book.volumeNumber ?? 0);
}

/* "Volumes que faltam": as séries da pessoa com buracos. Só para o dono. */
export async function loadMissingVolumesData({ owner, isOwner }: WidgetDataProps) {
  if (!isOwner) return { series: [] as MissingItem[] };

  const rows = await prisma.series.findMany({
    where: { userId: owner.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      spineColor: true,
      totalVolumes: true,
      knownVolumes: true,
      books: { orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }], include: { progress: true } },
    },
  });

  const series: MissingItem[] = rows
    .flatMap((row) => {
      const owned = row.books.flatMap((book) => (book.volumeNumber === null ? [] : [book.volumeNumber]));
      const missing = missingVolumes(owned, row.totalVolumes, row.knownVolumes);

      if (missing.length === 0) return [];

      const books = row.books
        .filter((book) => book.volumeNumber !== null)
        .map((book) => toSpineBook({ ...book, series: row }));
      const slots: MissingItem["slots"] = [
        ...books.map((book) => ({ kind: "book" as const, book })),
        ...missing.map((volume) => ({ kind: "gap" as const, volume })),
      ].sort((a, b) => slotNumber(a) - slotNumber(b));

      return [
        {
          id: row.id,
          name: row.name,
          missing,
          slots,
          coverUrl: row.books.find((book) => book.coverUrl)?.coverUrl ?? null,
        },
      ];
    })
    .slice(0, 24);

  return { series };
}
