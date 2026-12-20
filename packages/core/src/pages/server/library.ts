import { prisma } from "@rainbound/db";

import { getUserPreferences } from "../../preferences/server/preferences";
import { countUserSeries } from "../../series/server/series";
import { getUserShelves } from "../../shelves/server/shelves";

/*
 * O que a estante precisa além dos livros: as escolhas salvas, as
 * prateleiras, quantas séries e quantos livros de cada tipo (as abas das
 * prateleiras mostram só os tipos que a pessoa tem).
 */
export async function getLibraryContext(userId: string) {
  const [preferences, shelves, seriesCount, types] = await Promise.all([
    getUserPreferences(userId),
    getUserShelves(userId),
    countUserSeries(userId),
    prisma.book.groupBy({ by: ["type"], where: { userId }, _count: { _all: true } }),
  ]);

  const typeCounts = Object.fromEntries(types.map((row) => [row.type, row._count._all]));

  return { library: preferences.library, shelves, seriesCount, typeCounts };
}
