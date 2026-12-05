import { ReadingStatus } from "@/generated/prisma/enums";
import { sharesCreator } from "@/lib/books/creators";

/*
 * Séries: regras compartilhadas entre o formulário (navegador) e as
 * actions. Cada volume é um Book com `seriesId` e `volumeNumber`.
 */

export const SERIES_NAME_MAX = 120;
export const MAX_TOTAL_VOLUMES = 9999;
export const MAX_VOLUMES_PER_BATCH = 100;
export const DEFAULT_TITLE_PATTERN = "{série}, vol. {n}";
export const TITLE_PATTERN_MAX = 160;

/* Faixa de volumes com o mesmo status ("1–7 lidos"). */
export type StatusBand = {
  from: number;
  to: number;
  status: ReadingStatus;
};

const numberFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/* 10.5 → "10,5". */
export function formatVolumeNumber(value: number) {
  return numberFormatter.format(value);
}

/* Número de volume: positivo, até duas casas (10.5, 0.5 para prólogos). */
export function parseVolumeNumber(value: unknown): number | null {
  const number =
    typeof value === "number" ? value : Number(String(value ?? "").trim().replace(",", "."));

  if (!Number.isFinite(number) || number < 0 || number > MAX_TOTAL_VOLUMES) return null;

  return Math.round(number * 100) / 100;
}

/* Total de volumes publicados; vazio ou inválido = em andamento. */
export function parseTotalVolumes(value: unknown): number | null {
  const number = Number(value);

  return Number.isInteger(number) && number >= 1 && number <= MAX_TOTAL_VOLUMES ? number : null;
}

export function parseSeriesName(value: unknown): string | null {
  if (typeof value !== "string") return null;

  /* Sem chaves: "{n}" no nome viraria o número no título de cada volume. */
  const name = value.replace(/[{}]/g, "").trim().replace(/\s+/g, " ");

  return name && name.length <= SERIES_NAME_MAX ? name : null;
}

/* Inteiros de `first` a `last` (o lote só cria volumes inteiros; extras, à mão). */
export function volumeRange(first: number, last: number): number[] {
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first) return [];

  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/* Título de um volume pelo padrão: "{série}, vol. {n}" → "Mar de Cinzas, vol. 3". */
export function volumeTitle(pattern: string, seriesName: string, volume: number) {
  const base = pattern.trim() || DEFAULT_TITLE_PATTERN;

  return base
    .replaceAll("{série}", seriesName)
    .replaceAll("{serie}", seriesName)
    .replaceAll("{n}", formatVolumeNumber(volume))
    .trim();
}

/* Status de um volume: a última faixa que o contém vence; fora delas, "Quero ler". */
export function statusForVolume(bands: StatusBand[], volume: number): ReadingStatus {
  let status: ReadingStatus = ReadingStatus.WANT_TO_READ;

  for (const band of bands) {
    if (volume >= band.from && volume <= band.to) status = band.status;
  }

  return status;
}

/*
 * Atalho "Li até o volume N": do primeiro ao N lidos, o seguinte lendo
 * (se `readingNext`) e o resto "Quero ler".
 */
export function bandsFromReadUntil(
  first: number,
  last: number,
  readUntil: number,
  readingNext: boolean,
): StatusBand[] {
  const bands: StatusBand[] = [];
  const lastRead = Math.min(readUntil, last);

  if (lastRead >= first) bands.push({ from: first, to: lastRead, status: ReadingStatus.READ });

  let next = Math.max(lastRead + 1, first);

  if (readingNext && next <= last) {
    bands.push({ from: next, to: next, status: ReadingStatus.READING });
    next += 1;
  }

  if (next <= last) bands.push({ from: next, to: last, status: ReadingStatus.WANT_TO_READ });

  return bands;
}

export function parseStatusBands(value: unknown): StatusBand[] {
  let raw: unknown = value;

  if (typeof value === "string") {
    try {
      raw = JSON.parse(value);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(raw)) return [];

  return raw.flatMap((item) => {
    const from = parseVolumeNumber(item?.from);
    const to = parseVolumeNumber(item?.to);
    const status = item?.status;

    if (from === null || to === null || to < from) return [];
    if (!Object.values(ReadingStatus).includes(status)) return [];

    return [{ from, to, status: status as ReadingStatus }];
  }).slice(0, 20);
}

/*
 * Números que faltam entre 1 e o total (numa série em andamento, até onde
 * os lotes já chegaram ou o maior volume cadastrado). Só inteiros.
 */
export function missingVolumes(owned: number[], total: number | null, known: number | null = null) {
  const have = new Set(owned);
  const end = Math.max(total ?? known ?? 0, ...owned.map(Math.floor), 0);
  const missing: number[] = [];

  for (let volume = 1; volume <= end; volume++) {
    if (!have.has(volume)) missing.push(volume);
  }

  return missing;
}

/* Números inteiros em faixas, para listas curtas: [14, 15, 16, 22] → "14–16, 22". */
export function formatVolumeRanges(volumes: number[]) {
  const parts: string[] = [];
  let start: number | null = null;
  let previous: number | null = null;

  for (const volume of [...volumes].sort((a, b) => a - b)) {
    if (start !== null && previous !== null && volume === previous + 1) {
      previous = volume;
      continue;
    }

    if (start !== null && previous !== null) parts.push(start === previous ? `${start}` : `${start}–${previous}`);
    start = volume;
    previous = volume;
  }

  if (start !== null && previous !== null) parts.push(start === previous ? `${start}` : `${start}–${previous}`);

  return parts.join(", ");
}

/*
 * Edição em sequência depois do cadastro em lote: a página do livro, na
 * aba Detalhes, com a barra que passa pelos volumes de `from` a `to`.
 */
export function batchEditHref(bookId: number, seriesId: number, from: number, to: number) {
  return `/library/${bookId}?aba=detalhes&lote=${seriesId}&de=${from}&ate=${to}`;
}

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

export type VolumeForNext<T> = T & { volumeNumber: number | null; status: ReadingStatus };

export type NextVolumeChoice<T> =
  | { kind: "book"; volumeNumber: number; book: VolumeForNext<T> }
  | { kind: "missing"; volumeNumber: number }
  | { kind: "complete" }
  | { kind: "caughtUp" };

/*
 * O que vem depois do volume `current`: o primeiro número maior que ainda
 * não foi lido nem abandonado, seja um livro da estante ou um espaço vazio
 * (só inteiros, como em `missingVolumes`). Sem nenhum: série completa
 * (com total) ou em dia (em andamento).
 */
export function pickNextVolume<T>(
  current: number,
  volumes: VolumeForNext<T>[],
  total: number | null,
  known: number | null,
): NextVolumeChoice<T> {
  const owned = volumes.flatMap((book) => (book.volumeNumber === null ? [] : [book.volumeNumber]));
  const missing = missingVolumes(owned, total, known).find((volume) => volume > current);
  const book = volumes
    .filter(
      (item): item is VolumeForNext<T> & { volumeNumber: number } =>
        item.volumeNumber !== null &&
        item.volumeNumber > current &&
        item.status !== ReadingStatus.READ &&
        item.status !== ReadingStatus.ABANDONED,
    )
    .sort((a, b) => a.volumeNumber - b.volumeNumber)[0];

  if (missing !== undefined && (!book || missing < book.volumeNumber)) {
    return { kind: "missing", volumeNumber: missing };
  }

  if (book) return { kind: "book", volumeNumber: book.volumeNumber, book };

  return total !== null ? { kind: "complete" } : { kind: "caughtUp" };
}
