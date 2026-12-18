import { ReadingStatus } from "@rainbound/db/enums";

/*
 * Séries: regras compartilhadas entre o formulário (navegador) e as
 * actions. Cada volume é um Book com `seriesId` e `volumeNumber`.
 * O cadastro em lote fica em batch.ts, o título dos volumes em titles.ts
 * e o que liga um livro a uma série pelo título em match.ts.
 */

export const SERIES_NAME_MAX = 120;
export const MAX_TOTAL_VOLUMES = 9999;
export const MAX_VOLUMES_PER_BATCH = 100;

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

/* Séries por página na aba de séries da estante (/library?tipo=series). */
export const SERIES_PAGE_SIZE = 20;

type FilterableSeries = {
  name: string;
  creator: string | null;
  volumes: { status: ReadingStatus }[];
};

function searchText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/*
 * Busca e status da estante aplicados às séries: a busca procura no nome e
 * no autor (sem acento nem maiúsculas); o status deixa as séries que têm
 * algum volume nele (ex.: "Lendo" = com volume em andamento).
 */
export function filterSeries<T extends FilterableSeries>(
  series: T[],
  { q, status }: { q?: string; status?: ReadingStatus },
) {
  const query = q ? searchText(q) : "";

  return series.filter(
    (item) =>
      (!query || searchText(`${item.name} ${item.creator ?? ""}`).includes(query)) &&
      (!status || item.volumes.some((volume) => volume.status === status)),
  );
}
