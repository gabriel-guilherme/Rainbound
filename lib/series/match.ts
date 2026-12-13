import { sharesCreator } from "@/lib/books/creators";

import { parseVolumeNumber } from "./rules";

/*
 * Ligação de um livro a uma série pelo título (compartilhado): nome da
 * série no título, número do volume e a série provável.
 */

export function normalizeForMatch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function titleMatchesSeries(title: string, seriesName: string) {
  const name = normalizeForMatch(seriesName);

  return name.length > 0 && ` ${normalizeForMatch(title)} `.includes(` ${name} `);
}

/*
 * Número do volume tirado do título, para sugerir o espaço: "vol. 3",
 * "volume 10,5", "#4", "nº 2", "tomo 7"; sem marcador, só o número no
 * fim quando o título leva o nome da série ("Mar de Cinzas 3").
 */
export function guessVolumeFromTitle(title: string, seriesName?: string): number | null {
  const marked = title.match(/(?:\bvol(?:ume)?\.?|#|\bn[º°o.]|\btomo|\blivro|\bparte|\bedi[çc][ãa]o)\s*(\d+(?:[.,]\d+)?)/i);

  if (marked) return parseVolumeNumber(marked[1]);

  const trailing = title.match(/(\d+(?:[.,]\d+)?)\s*$/);

  if (trailing && seriesName && titleMatchesSeries(title, seriesName)) {
    const number = parseVolumeNumber(trailing[1]);

    if (number !== null && number < 1000) return number;
  }

  return null;
}

/* O que a sugestão precisa de cada série (formato de `listSeriesSlots`). */
type SuggestableSeries = {
  id: number;
  name: string;
  creator: string | null;
  taken: { bookId: number; volume: number }[];
};

/*
 * Série provável de um livro fora de série: a com o nome no título (a de
 * nome mais longo, se mais de uma) ou, sem ela, a única do mesmo autor.
 * O volume vem do título, se livre (o próprio livro, `bookId`, não ocupa).
 */
export function suggestSeriesSlot(
  series: SuggestableSeries[],
  title: string,
  creator: string | null,
  bookId?: number,
): { seriesId: number; volume: string } | null {
  if (!title.trim()) return null;

  const byTitle = series
    .filter((item) => titleMatchesSeries(title, item.name))
    .sort((a, b) => b.name.length - a.name.length)[0];
  const byAuthor = creator ? series.filter((item) => sharesCreator(item.creator, creator)) : [];
  const match = byTitle ?? (byAuthor.length === 1 ? byAuthor[0] : undefined);

  if (!match) return null;

  const guess = guessVolumeFromTitle(title, match.name);
  const isFree = guess !== null && !match.taken.some((slot) => slot.volume === guess && slot.bookId !== bookId);

  return { seriesId: match.id, volume: isFree ? String(guess) : "" };
}
