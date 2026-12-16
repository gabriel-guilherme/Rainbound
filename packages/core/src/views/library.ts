import { getUserPreferences } from "../preferences/server";
import { countUserSeries } from "../series/server";
import { getUserShelves } from "../shelves/server";

/* O que a estante precisa além dos livros: as escolhas salvas, as prateleiras e quantas séries. */
export async function getLibraryContext(userId: string) {
  const [preferences, shelves, seriesCount] = await Promise.all([
    getUserPreferences(userId),
    getUserShelves(userId),
    countUserSeries(userId),
  ]);

  return { library: preferences.library, shelves, seriesCount };
}
