import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { visibleBooks } from "../../../books/privacy";
import { toSpineBook, type SpineBook } from "../../../books/spine";
import { activitySeriesHref } from "../../../social/activityFormat";
import type { WidgetDataProps } from "../../../widgets/types";

/* Séries carregadas (o resto aparece rolando). */
const MAX_SERIES = 24;

export type SeriesItem = {
  id: number;
  name: string;
  href: string | null;
  read: number;
  /* Total conhecido ou, sem ele, os volumes na estante. */
  total: number;
  totalKnown: boolean;
  next: SpineBook | null;
  volumes: SpineBook[];
};

/* "Séries em andamento": as que a pessoa ainda não terminou, da mexida por último. */
export async function loadSeriesData({ owner, isOwner }: WidgetDataProps) {
  const rows = await prisma.series.findMany({
    where: { userId: owner.id },
    select: {
      id: true,
      name: true,
      spineColor: true,
      totalVolumes: true,
      workSeriesId: true,
      books: {
        where: visibleBooks(isOwner),
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        include: { progress: true },
      },
    },
  });

  const series = rows
    .flatMap((row) => {
      if (row.books.length === 0) return [];

      const volumes = row.books.map((book) => toSpineBook({ ...book, series: row }));
      const read = volumes.filter((book) => book.status === ReadingStatus.READ).length;
      const total = Math.max(row.totalVolumes ?? 0, volumes.length);
      const finished = row.totalVolumes !== null && read >= row.totalVolumes;

      if (finished || read === total) return [];

      const item: SeriesItem = {
        id: row.id,
        name: row.name,
        href: activitySeriesHref(row, isOwner),
        read,
        total,
        totalKnown: row.totalVolumes !== null,
        next:
          volumes.find((book) => book.status === ReadingStatus.READING) ??
          volumes.find((book) => book.status === ReadingStatus.WANT_TO_READ) ??
          null,
        volumes,
      };
      const touchedAt = Math.max(...row.books.map((book) => book.updatedAt.getTime()));

      return [{ item, touchedAt }];
    })
    .sort((a, b) => b.touchedAt - a.touchedAt)
    .slice(0, MAX_SERIES)
    .map(({ item }) => item);

  return { series };
}
