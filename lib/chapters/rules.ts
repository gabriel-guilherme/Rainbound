import { ContentType, ReleaseStatus } from "@/generated/prisma/enums";

/*
 * Obras acompanhadas por capítulos (mangá e webtoon lidos fora do site,
 * semana a semana): regras compartilhadas entre o servidor e o navegador.
 * O capítulo lido fica no progresso (`manual-chapter:N`); o último lançado,
 * anotado pela pessoa, em `latestChapter`/`latestChapterAt`, e o dia de
 * lançamento estima os que saíram depois.
 */

export const CHAPTER_LOCATOR_PREFIX = "manual-chapter:";
export const MAX_CHAPTER = 99_999;

const DAY_MS = 24 * 60 * 60 * 1000;

/* Só mangá e webtoon têm a escolha "acompanhar por capítulos". */
export function supportsChapters(type: ContentType) {
  return type === ContentType.MANGA || type === ContentType.WEBTOON;
}

/* Webtoon começa por capítulos (quase sempre lido online); mangá, por volumes. */
export function defaultByChapters(type: ContentType) {
  return type === ContentType.WEBTOON;
}

/* Escolha "Acompanhar por" (cadastro e aba Detalhes; campo `trackBy`). */
export type TrackBy = "volumes" | "chapters";

export const TRACK_BY_OPTIONS: { value: TrackBy; label: string }[] = [
  { value: "volumes", label: "Volumes" },
  { value: "chapters", label: "Capítulos" },
];

/*
 * Se o livro está no modo capítulo: só mangá/webtoon fora de série (um
 * volume de série é um volume). Trocar de tipo ou entrar numa série
 * desliga sem precisar mexer no campo.
 */
export function tracksChapters(book: { byChapters: boolean; type: ContentType; seriesId: number | null }) {
  return book.byChapters && supportsChapters(book.type) && book.seriesId === null;
}

export const releaseStatusLabel: Record<ReleaseStatus, string> = {
  ONGOING: "Em andamento",
  HIATUS: "Em hiato",
  FINISHED: "Completo",
};

export const releaseStatusOptions = Object.values(ReleaseStatus).map((value) => ({
  value,
  label: releaseStatusLabel[value],
}));

/* 0 = domingo ... 6 = sábado, como Date.getUTCDay(). */
export const WEEKDAY_LABELS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

export function parseReleaseStatus(value: unknown): ReleaseStatus | null {
  return Object.values(ReleaseStatus).includes(value as ReleaseStatus) ? (value as ReleaseStatus) : null;
}

export function parseWeekday(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;

  const number = Number(value);

  return Number.isInteger(number) && number >= 0 && number <= 6 ? number : null;
}

/* Número de capítulo: positivo, até uma casa (capítulo 10.5 existe). */
export function parseChapter(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;

  const number = typeof value === "number" ? value : Number(String(value).trim().replace(",", "."));

  if (!Number.isFinite(number) || number < 0 || number > MAX_CHAPTER) return null;

  return Math.round(number * 10) / 10;
}

const chapterFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function formatChapter(value: number) {
  return chapterFormatter.format(value);
}

/* Capítulo lido, tirado do locator do progresso (null se não é registro por capítulo). */
export function chapterFromLocator(locator: string | null | undefined): number | null {
  if (!locator?.startsWith(CHAPTER_LOCATOR_PREFIX)) return null;

  return parseChapter(locator.slice(CHAPTER_LOCATOR_PREFIX.length));
}

type ReleaseInfo = {
  releaseStatus: ReleaseStatus | null;
  releaseWeekday: number | null;
  latestChapter: number | null;
  latestChapterAt: Date | string | null;
};

/* Quantas vezes o dia da semana cai nos dias depois de `from` até `to` (inclusive), em UTC. */
function weekdaysBetween(from: Date, to: Date, weekday: number) {
  const start = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()) + DAY_MS;
  const end = Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate());
  const days = Math.floor((end - start) / DAY_MS) + 1;

  if (days <= 0) return 0;

  const offset = (weekday - new Date(start).getUTCDay() + 7) % 7;

  return offset >= days ? 0 : Math.floor((days - 1 - offset) / 7) + 1;
}

/*
 * Último capítulo lançado: o anotado e, numa obra em andamento com dia de
 * lançamento, mais um por semana desde a anotação (contado pelos dias da
 * semana em UTC: aproximado, a pessoa corrige quando quiser). Em hiato ou
 * completa, fica o anotado. Null se nada foi anotado.
 */
export function estimateLatestChapter(book: ReleaseInfo, now = new Date()): number | null {
  if (book.latestChapter === null) return null;

  if (book.releaseStatus !== ReleaseStatus.ONGOING || book.releaseWeekday === null || !book.latestChapterAt) {
    return book.latestChapter;
  }

  const since = new Date(book.latestChapterAt);

  return Math.floor(book.latestChapter) + weekdaysBetween(since, now, book.releaseWeekday);
}

/*
 * Capítulos lançados que a pessoa ainda não leu (o "+N novos"). Zero sem
 * o modo capítulo, sem anotação ou quando ela está em dia.
 */
export function newChaptersCount(
  book: ReleaseInfo & { byChapters: boolean },
  progress: { locator: string | null } | null,
  now = new Date(),
) {
  if (!book.byChapters) return 0;

  const latest = estimateLatestChapter(book, now);

  if (latest === null) return 0;

  const read = chapterFromLocator(progress?.locator) ?? 0;

  return Math.max(0, Math.floor(latest) - Math.floor(read));
}

/* Texto do selo: "+1 novo", "+3 novos". */
export function newChaptersLabel(count: number) {
  return `+${count} ${count === 1 ? "novo" : "novos"}`;
}

/*
 * Progresso a gravar para "parei no capítulo N". A porcentagem é sobre o
 * último lançado (numa obra completa, o último capítulo dela); só chega a
 * 100% (e marca "Lido") numa obra completa lida até o fim: em dia com uma
 * obra em andamento não é ter terminado.
 */
export function chapterProgress(chapter: number, book: ReleaseInfo, now = new Date()) {
  const total = estimateLatestChapter(book, now);
  const ratio = total ? Math.min(chapter / total, 1) : 0;
  const reachedEnd = book.releaseStatus === ReleaseStatus.FINISHED && total !== null && chapter >= total;
  const percentage = reachedEnd ? 100 : Math.min(Math.round(ratio * 1000) / 10, 99);

  return {
    currentPosition: Math.floor(chapter),
    totalPositions: total ? Math.floor(total) : null,
    percentage,
    locator: `${CHAPTER_LOCATOR_PREFIX}${chapter}`,
  };
}
