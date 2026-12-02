import { unstable_cache } from "next/cache";

import { ContentType } from "@/generated/prisma/enums";
import { allowedCoverUrl } from "@/lib/books/covers";
import { guessVolumeFromTitle, normalizeForMatch, parseVolumeNumber } from "@/lib/series/rules";

import { isMetronConfigured, listMetronIssueCovers } from "./metron";
import { searchOpenLibraryCovers } from "./openLibrary";
import { seriesNameFromTitle } from "./rules";

/* Volumes por pedido: cada um que falta na busca geral vira uma busca a mais no Open Library. */
export const COVERS_PER_REQUEST = 12;

const BROAD_LIMIT = 100;
const SINGLE_LIMIT = 10;
const PARALLEL = 3;

const DAY = 60 * 60 * 24;
const cachedMetronCovers = unstable_cache(listMetronIssueCovers, ["metron-issue-covers"], { revalidate: DAY });

/*
 * Nome sem espaços, pontuação nem "x" solto: "Hunter x Hunter" e
 * "HUNTER×HUNTER" viram os dois "hunterhunter".
 */
function compact(value: string) {
  return normalizeForMatch(value).replace(/\bx\b/g, "").replace(/\s+/g, "");
}

/* Número do volume no título: com marcador ("vol. 3", "#3") ou solto no fim ("HUNTER×HUNTER 3"). */
function volumeInTitle(title: string) {
  const marked = guessVolumeFromTitle(title);

  if (marked !== null) return marked;

  const trailing = title.match(/(\d+(?:[.,]\d+)?)\s*$/);

  return trailing ? parseVolumeNumber(trailing[1]) : null;
}

/*
 * Capa de cada volume (número → URL) entre os títulos achados: só os de
 * nome igual ao da série sem o número ("One Piece Party 3" não vale como
 * "One Piece" 3) e com o número no título.
 */
function coversFromTitles(results: { title: string; coverUrl: string }[], seriesName: string) {
  const covers = new Map<number, string>();
  const name = compact(seriesName);

  for (const { title, coverUrl } of results) {
    if (!name || compact(seriesNameFromTitle(title)) !== name) continue;

    const volume = volumeInTitle(title);

    if (volume !== null && !covers.has(volume)) covers.set(volume, coverUrl);
  }

  return covers;
}

/* Roda `task` em cada item, `PARALLEL` por vez (o Open Library pede uso moderado). */
async function inBatches<T>(items: T[], task: (item: T) => Promise<void>) {
  for (let index = 0; index < items.length; index += PARALLEL) {
    await Promise.all(items.slice(index, index + PARALLEL).map(task));
  }
}

/*
 * Capa de cada volume de uma série. Quadrinhos: as edições do Metron, que
 * têm capa própria. O resto: o Open Library, primeiro numa busca pelo nome
 * da série e, para os volumes que faltarem, uma busca por "nome N".
 * Volume sem capa achada fica de fora do resultado.
 */
export async function findVolumeCovers(
  seriesName: string,
  type: ContentType,
  volumes: number[],
): Promise<Record<string, string>> {
  const found = new Map<number, string>();

  if (type === ContentType.COMIC && isMetronConfigured()) {
    const covers = await cachedMetronCovers(seriesName).catch((error) => {
      console.error("Capas no Metron falharam:", error);
      return {} as Record<string, string>;
    });

    for (const volume of volumes) {
      const cover = covers[String(volume)];
      if (cover) found.set(volume, cover);
    }
  }

  const missing = () => volumes.filter((volume) => !found.has(volume));

  if (missing().length > 0) {
    const broad = await searchOpenLibraryCovers(seriesName, BROAD_LIMIT).catch(() => []);

    for (const [volume, cover] of coversFromTitles(broad, seriesName)) {
      if (volumes.includes(volume) && !found.has(volume)) found.set(volume, cover);
    }
  }

  await inBatches(missing(), async (volume) => {
    const results = await searchOpenLibraryCovers(`${seriesName} ${volume}`, SINGLE_LIMIT).catch(() => []);
    const cover = coversFromTitles(results, seriesName).get(volume);

    if (cover) found.set(volume, cover);
  });

  const result: Record<string, string> = {};

  for (const [volume, cover] of found) {
    const safe = allowedCoverUrl(cover);
    if (safe) result[String(volume)] = safe;
  }

  return result;
}
