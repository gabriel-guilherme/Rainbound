import { ReadingStatus } from "@/generated/prisma/enums";

import { MAX_TOTAL_VOLUMES, MAX_VOLUMES_PER_BATCH, parseVolumeNumber } from "./rules";

/*
 * Cadastro em lote de uma série (compartilhado): os intervalos de volumes,
 * o status de cada um pelo "Li até" e o link da edição em sequência.
 */

/* Faixa de volumes com o mesmo status ("1–7 lidos"). */
export type StatusBand = {
  from: number;
  to: number;
  status: ReadingStatus;
};

/* Inteiros de `first` a `last` (o lote só cria volumes inteiros; extras, à mão). */
export function volumeRange(first: number, last: number): number[] {
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 0 || last < first) return [];
  if (last > MAX_TOTAL_VOLUMES) return [];

  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

export type VolumeSpan = { first: number; last: number };
export const MAX_VOLUME_SPANS = 20;

/*
 * Volumes de todos os intervalos, sem repetir e em ordem. Um intervalo
 * inválido (fora da faixa ou ao contrário) anula tudo: melhor pedir para
 * conferir do que cadastrar só parte.
 */
export function volumesFromSpans(spans: VolumeSpan[]): number[] {
  const volumes = new Set<number>();

  for (const span of spans) {
    const range = volumeRange(span.first, span.last);

    if (range.length === 0) return [];
    for (const volume of range) volumes.add(volume);
  }

  return [...volumes].sort((a, b) => a - b);
}

/* Intervalos vindos do formulário (JSON [{"first":1,"last":3}]). */
export function parseVolumeSpans(value: unknown): VolumeSpan[] {
  try {
    const raw: unknown = JSON.parse(String(value ?? "[]"));

    if (!Array.isArray(raw)) return [];

    return raw.slice(0, MAX_VOLUME_SPANS).map((item) => ({ first: Number(item?.first), last: Number(item?.last) }));
  } catch {
    return [];
  }
}

/* Status de um volume: a última faixa que o contém vence; fora delas, "Quero ler". */
export function statusForVolume(bands: StatusBand[], volume: number): ReadingStatus {
  let status: ReadingStatus = ReadingStatus.WANT_TO_READ;

  for (const band of bands) {
    if (volume >= band.from && volume <= band.to) status = band.status;
  }

  return status;
}

/* O primeiro volume do lote depois do "Li até" (com buracos, o seguinte que a pessoa tem). */
export function nextVolumeAfter(volumes: number[], readUntil: number): number | null {
  return volumes.find((volume) => volume > readUntil) ?? null;
}

/*
 * Atalho "Li até o volume N" sobre os volumes do lote (em ordem): até N
 * lidos, o seguinte do lote lendo (se `readingNext`) e o resto "Quero
 * ler". Com buracos ("1–3 e 5–7", li até o 3), o seguinte é o 5.
 */
export function bandsForBatch(volumes: number[], readUntil: number, readingNext: boolean): StatusBand[] {
  if (volumes.length === 0 || !Number.isFinite(readUntil)) return [];

  const first = volumes[0];
  const last = volumes[volumes.length - 1];
  const bands: StatusBand[] = [];
  const lastRead = Math.min(readUntil, last);

  if (lastRead >= first) bands.push({ from: first, to: lastRead, status: ReadingStatus.READ });

  const next = nextVolumeAfter(volumes, readUntil);

  if (next === null) return bands;

  if (readingNext) {
    bands.push({ from: next, to: next, status: ReadingStatus.READING });
    if (next < last) bands.push({ from: next + 1, to: last, status: ReadingStatus.WANT_TO_READ });
  } else {
    bands.push({ from: next, to: last, status: ReadingStatus.WANT_TO_READ });
  }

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
 * Volumes de um lote numa forma curta para a URL: [1, 2, 3, 5, 6, 7] →
 * "1-3,5-7". Só inteiros (o lote só cria inteiros).
 */
export function encodeBatchVolumes(volumes: number[]) {
  const parts: string[] = [];
  const sorted = [...new Set(volumes.filter(Number.isInteger))].sort((a, b) => a - b);

  for (let index = 0; index < sorted.length; ) {
    let end = index;

    while (end + 1 < sorted.length && sorted[end + 1] === sorted[end] + 1) end += 1;
    parts.push(index === end ? `${sorted[index]}` : `${sorted[index]}-${sorted[end]}`);
    index = end + 1;
  }

  return parts.join(",");
}

/* "1-3,5-7" → [1, 2, 3, 5, 6, 7]; inválido ou grande demais → null. */
export function decodeBatchVolumes(value: unknown): number[] | null {
  if (typeof value !== "string" || !/^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(value)) return null;

  const volumes = new Set<number>();

  for (const part of value.split(",")) {
    const [first, last = first] = part.split("-").map(Number);
    const range = volumeRange(first, last);

    if (range.length === 0) return null;
    for (const volume of range) volumes.add(volume);
    if (volumes.size > MAX_VOLUMES_PER_BATCH) return null;
  }

  return [...volumes].sort((a, b) => a - b);
}

/*
 * Edição em sequência depois do cadastro em lote: a página do livro, na
 * aba Detalhes, com a barra que passa só pelos volumes criados no lote
 * (`volumes`, já em "1-3,5-7"), mesmo com outros da série no meio.
 */
export function batchEditHref(bookId: number, seriesId: number, volumes: string) {
  return `/library/${bookId}?aba=detalhes&lote=${seriesId}&volumes=${volumes}`;
}
