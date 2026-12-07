import type { Prisma } from "@/generated/prisma/client";
import type { ContentType } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";

import { seriesMatchKey, workMatchKey } from "./keys";
import { refreshWorkDetails, refreshWorkSeriesDetails } from "./details";
import { refreshExploreStats, scheduleExploreStatsRefresh } from "./stats";

/*
 * Ligação dos livros e séries das pessoas às obras e séries
 * compartilhadas do Explorar (Work, WorkSeries). Ordem de preferência:
 * 1. id do catálogo escolhido no cadastro (`sourceKey`);
 * 2. volume de série: a série compartilhada + o número do volume;
 * 3. título, sobrenome do autor e tipo normalizados (`matchKey`).
 * Uma ligação pelo catálogo vale mais que o título: editar o título não
 * a desfaz.
 *
 * As actions chamam isto depois de gravar; uma falha aqui vai para o log
 * e não desfaz o que a pessoa fez (a reconexão do admin conserta). Depois,
 * os números do Explorar são atualizados em segundo plano (lib/works/stats.ts).
 */

const bookSelect = {
  id: true,
  title: true,
  creator: true,
  type: true,
  coverUrl: true,
  isPrivate: true,
  seriesId: true,
  volumeNumber: true,
  workId: true,
  work: { select: { sourceKey: true, seriesId: true, volumeNumber: true, type: true } },
  series: { select: { workSeriesId: true } },
} satisfies Prisma.BookSelect;

type LinkBook = Prisma.BookGetPayload<{ select: typeof bookSelect }>;

const seriesSelect = {
  id: true,
  name: true,
  creator: true,
  type: true,
  totalVolumes: true,
  workSeriesId: true,
  workSeries: { select: { sourceKey: true, type: true, totalVolumes: true } },
} satisfies Prisma.SeriesSelect;

type LinkSeries = Prisma.SeriesGetPayload<{ select: typeof seriesSelect }>;

type LinkOptions = {
  /** Id do catálogo escolhido no cadastro (já validado em lib/works/keys.ts). */
  sourceKey?: string | null;
  /** Obra ou série escolhida no Explorar ("Colocar na estante"): liga direto a ela, se for do mesmo tipo. */
  workId?: number | null;
  workSeriesId?: number | null;
  /** Título, nome ou tipo mudou: procura de novo, salvo ligação pelo catálogo. */
  rematch?: boolean;
  /**
   * O livro acabou de sair de uma série: a ligação ao volume veio dela e
   * cai (procura de novo pelo título), para ele não contar mais na série.
   */
  leftSeries?: boolean;
};

async function afterWrite(task: Promise<unknown>) {
  try {
    await task;
  } catch (error) {
    console.error("Ligação com o Explorar falhou:", error);
  }

  scheduleExploreStatsRefresh();
}

/* Volume que pertence à série compartilhada (precisa de série e número). */
function isSeriesVolume(book: LinkBook) {
  return book.series?.workSeriesId != null && book.volumeNumber != null;
}

/* ---------- Séries ---------- */

async function resolveWorkSeries(series: LinkSeries, { sourceKey, rematch, workSeriesId }: LinkOptions) {
  if (workSeriesId) {
    const chosen = await prisma.workSeries.findUnique({ where: { id: workSeriesId }, select: { id: true, type: true } });

    if (chosen?.type === series.type) return chosen.id;
  }

  const keepCatalog = series.workSeries?.sourceKey && series.workSeries.type === series.type;

  if (series.workSeriesId && !sourceKey && (!rematch || keepCatalog)) return series.workSeriesId;

  const data = {
    name: series.name,
    creator: series.creator,
    type: series.type,
    totalVolumes: series.totalVolumes,
    matchKey: seriesMatchKey(series.name, series.type),
  };

  if (sourceKey) {
    const found = await prisma.workSeries.upsert({
      where: { sourceKey },
      create: { ...data, sourceKey },
      update: {},
      select: { id: true },
    });

    return found.id;
  }

  const match = await prisma.workSeries.findFirst({
    where: { matchKey: data.matchKey },
    orderBy: { id: "asc" },
    select: { id: true },
  });

  return match?.id ?? (await prisma.workSeries.create({ data, select: { id: true } })).id;
}

async function linkSeriesRecord(series: LinkSeries, options: LinkOptions) {
  const workSeriesId = await resolveWorkSeries(series, options);

  if (workSeriesId !== series.workSeriesId) {
    await prisma.series.update({ where: { id: series.id }, data: { workSeriesId } });
  }

  /* O maior total informado vale para todo mundo. */
  if (series.totalVolumes) {
    await prisma.workSeries.updateMany({
      where: { id: workSeriesId, OR: [{ totalVolumes: null }, { totalVolumes: { lt: series.totalVolumes } }] },
      data: { totalVolumes: series.totalVolumes },
    });
  }

  /* A série compartilhada nova ganhou esta (ou o nome dela mudou); a antiga, se trocou, perdeu. */
  await refreshWorkSeriesDetails(workSeriesId);
  if (series.workSeriesId !== null && series.workSeriesId !== workSeriesId) {
    await refreshWorkSeriesDetails(series.workSeriesId);
  }

  return workSeriesId;
}

/* ---------- Obras ---------- */

function workData(book: LinkBook, type: ContentType) {
  return {
    title: book.title,
    creator: book.creator,
    type,
    /* Capa só de livro público: a obra aparece para todo mundo. */
    coverUrl: book.isPrivate ? null : book.coverUrl,
    matchKey: workMatchKey(book.title, book.creator, type),
  };
}

async function resolveWork(book: LinkBook, { sourceKey, rematch, workId, leftSeries }: LinkOptions) {
  if (isSeriesVolume(book)) {
    const seriesId = book.series!.workSeriesId!;
    const volumeNumber = book.volumeNumber!;

    if (book.work?.seriesId === seriesId && book.work.volumeNumber === volumeNumber) return book.workId!;

    const found = await prisma.work.upsert({
      where: { seriesId_volumeNumber: { seriesId, volumeNumber } },
      create: { ...workData(book, book.type), seriesId, volumeNumber },
      update: {},
      select: { id: true },
    });

    return found.id;
  }

  /* Escolhida no Explorar: pode ser um volume de série, mesmo o livro estando fora dela. */
  if (workId) {
    const chosen = await prisma.work.findUnique({ where: { id: workId }, select: { id: true, type: true } });

    if (chosen?.type === book.type) return chosen.id;
  }

  if (sourceKey) {
    const found = await prisma.work.upsert({
      where: { sourceKey },
      create: { ...workData(book, book.type), sourceKey },
      update: {},
      select: { id: true },
    });

    return found.id;
  }

  /*
   * Livro fora de série mantém a obra que tem (inclusive um volume
   * escolhido no Explorar); com título novo, procura de novo, salvo
   * ligação pelo catálogo ou a um volume. Saindo de uma série, o volume
   * dela não vale mais.
   */
  const current = book.work;
  const sameType = current !== null && current.type === book.type;
  const keepChosen = sameType && (current.sourceKey !== null || (current.seriesId !== null && !leftSeries));

  if (book.workId && sameType && (!(rematch || leftSeries) || keepChosen)) return book.workId;

  const data = workData(book, book.type);
  const match = await prisma.work.findFirst({
    where: { matchKey: data.matchKey, seriesId: null },
    orderBy: { id: "asc" },
    select: { id: true },
  });

  return match?.id ?? (await prisma.work.create({ data, select: { id: true } })).id;
}

async function linkBookRecord(book: LinkBook, options: LinkOptions) {
  const workId = await resolveWork(book, options);

  if (workId !== book.workId) {
    await prisma.book.update({ where: { id: book.id }, data: { workId } });
  }

  /* A obra nova ganhou um livro (ou o dele mudou, inclusive a capa); a antiga, se trocou, perdeu um. */
  await refreshWorkDetails(workId);
  if (book.workId !== null && book.workId !== workId) await refreshWorkDetails(book.workId);
}

/* Série primeiro (os volumes dependem dela), depois o livro. */
async function linkBookById(bookId: number, options: LinkOptions) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { ...bookSelect, series: { select: seriesSelect } },
  });

  if (!book) return;

  let workSeriesId = book.series?.workSeriesId ?? null;

  if (book.series && workSeriesId === null) {
    workSeriesId = await linkSeriesRecord(book.series, {});
  }

  await linkBookRecord({ ...book, series: book.series ? { workSeriesId } : null }, options);
}

async function linkSeriesById(seriesId: number, options: LinkOptions) {
  const series = await prisma.series.findUnique({ where: { id: seriesId }, select: seriesSelect });

  if (!series) return;

  await linkSeriesRecord(series, options);

  const books = await prisma.book.findMany({ where: { seriesId }, select: bookSelect, orderBy: { id: "asc" } });

  for (const book of books) await linkBookRecord(book, { rematch: options.rematch });
}

/* Ligação que não bate mais com a série ou o volume do livro. */
function isStale(book: LinkBook) {
  if (book.workId === null || book.work === null) return true;

  if (isSeriesVolume(book)) {
    return book.work.seriesId !== book.series!.workSeriesId || book.work.volumeNumber !== book.volumeNumber;
  }

  /* Fora de série, um livro pode continuar ligado a um volume (ver resolveWork). */
  return book.work.type !== book.type;
}

/*
 * Confere tudo de uma pessoa e liga o que falta ou mudou (livro que
 * entrou ou saiu de série, volume trocado, livro antigo sem obra).
 */
async function syncUser(userId: string) {
  const series = await prisma.series.findMany({
    where: { userId, workSeriesId: null },
    select: seriesSelect,
    orderBy: { id: "asc" },
  });

  for (const item of series) await linkSeriesRecord(item, {});

  const books = await prisma.book.findMany({ where: { userId }, select: bookSelect, orderBy: { id: "asc" } });

  for (const book of books.filter(isStale)) await linkBookRecord(book, {});
}

/* ---------- Para as actions ---------- */

export function linkBookToWork(bookId: number, options: LinkOptions = {}) {
  return afterWrite(linkBookById(bookId, options));
}

export function linkSeriesToWorks(seriesId: number, options: LinkOptions = {}) {
  return afterWrite(linkSeriesById(seriesId, options));
}

export function syncUserWorks(userId: string) {
  return afterWrite(syncUser(userId));
}

function uniqueIds(ids: (number | null | undefined)[]) {
  return [...new Set(ids.filter((id): id is number => typeof id === "number"))];
}

/*
 * Depois de apagar livros ou séries, ou de trocar a privacidade de um
 * livro: o título e o autor dessas obras, e o nome e o autor dessas
 * séries compartilhadas, são recalculados com o que conta agora.
 */
export function refreshWorks(workIds: (number | null)[], workSeriesIds: (number | null | undefined)[] = []) {
  return afterWrite(
    Promise.all([
      ...uniqueIds(workIds).map(refreshWorkDetails),
      ...uniqueIds(workSeriesIds).map(refreshWorkSeriesDetails),
    ]),
  );
}

/* A obra e a série compartilhada de um livro, depois de apagá-lo ou trocar a privacidade dele. */
export async function refreshBookWorks(book: { workId: number | null; seriesId: number | null }) {
  const series = book.seriesId
    ? await prisma.series.findUnique({ where: { id: book.seriesId }, select: { workSeriesId: true } })
    : null;

  await refreshWorks([book.workId], [series?.workSeriesId]);
}

/*
 * Reconexão do admin: liga os livros de todo mundo, apaga obras e séries
 * que ficaram sem ninguém e recalcula título, nome e autor das obras e
 * séries (as de antes de eles acompanharem as edições).
 */
export async function relinkAllWorks() {
  const users = await prisma.user.findMany({
    where: { books: { some: {} } },
    select: { id: true },
  });

  for (const user of users) await syncUser(user.id);

  const [works, series] = await prisma.$transaction([
    prisma.work.deleteMany({ where: { books: { none: {} } } }),
    prisma.workSeries.deleteMany({ where: { works: { none: {} }, userSeries: { none: {} } } }),
  ]);

  const [remainingWorks, remainingSeries] = await Promise.all([
    prisma.work.findMany({ select: { id: true }, orderBy: { id: "asc" } }),
    prisma.workSeries.findMany({ select: { id: true }, orderBy: { id: "asc" } }),
  ]);

  for (const work of remainingWorks) await refreshWorkDetails(work.id);
  for (const item of remainingSeries) await refreshWorkSeriesDetails(item.id);

  await refreshExploreStats();

  const [linkedBooks, totalWorks, totalSeries] = await Promise.all([
    prisma.book.count({ where: { workId: { not: null } } }),
    prisma.work.count(),
    prisma.workSeries.count(),
  ]);

  return { linkedBooks, totalWorks, totalSeries, removed: works.count + series.count };
}
