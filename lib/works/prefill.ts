import type { ContentType } from "@/generated/prisma/enums";
import { shareableCoverUrl } from "@/lib/books/covers";
import { prisma } from "@/lib/services/prisma";

/*
 * "Colocar na estante" a partir do Explorar: os dados de uma obra ou
 * série compartilhada para preencher o cadastro (/library/new?explorar=).
 * O cadastro manda de volta o id dela (workId, workSeriesId) e o livro
 * ou a série nasce ligado a ela (lib/works/link.ts). Só a capa de
 * catálogo vem junto (shareableCoverUrl).
 */

export type WorkPrefill = {
  workId: number;
  title: string;
  creator: string;
  type: ContentType;
  coverUrl: string;
  sourceKey: string;
  /* Volume de série que a pessoa já tem: a série dela e o número, já escolhidos. */
  seriesSlot: { seriesId: number; volume: string } | null;
};

export type SeriesPrefill = {
  workSeriesId: number;
  name: string;
  creator: string;
  type: ContentType;
  totalVolumes: string;
  coverUrl: string;
  sourceKey: string;
};

export async function getWorkPrefill(userId: string, workId: number): Promise<WorkPrefill | null> {
  if (!Number.isSafeInteger(workId) || workId <= 0) return null;

  const work = await prisma.work.findUnique({
    where: { id: workId },
    select: { id: true, title: true, creator: true, type: true, coverUrl: true, sourceKey: true, seriesId: true, volumeNumber: true },
  });

  if (!work) return null;

  const mySeries = work.seriesId
    ? await prisma.series.findFirst({ where: { userId, workSeriesId: work.seriesId }, select: { id: true } })
    : null;

  return {
    workId: work.id,
    title: work.title,
    creator: work.creator ?? "",
    type: work.type,
    coverUrl: shareableCoverUrl(work.coverUrl) ?? "",
    sourceKey: work.sourceKey ?? "",
    seriesSlot:
      mySeries && work.volumeNumber !== null ? { seriesId: mySeries.id, volume: String(work.volumeNumber) } : null,
  };
}

/*
 * Série do Explorar para o cadastro em lote. Se a pessoa já tem essa
 * série, devolve só o id da dela (o cadastro abre "adicionar volumes").
 */
export async function getSeriesPrefill(
  userId: string,
  workSeriesId: number,
): Promise<{ prefill: SeriesPrefill } | { mySeriesId: number } | null> {
  if (!Number.isSafeInteger(workSeriesId) || workSeriesId <= 0) return null;

  const [series, mine] = await Promise.all([
    prisma.workSeries.findUnique({
      where: { id: workSeriesId },
      select: {
        id: true,
        name: true,
        creator: true,
        type: true,
        totalVolumes: true,
        coverUrl: true,
        sourceKey: true,
        works: { where: { coverUrl: { not: null } }, orderBy: { volumeNumber: "asc" }, take: 1, select: { coverUrl: true } },
      },
    }),
    prisma.series.findFirst({ where: { userId, workSeriesId }, select: { id: true } }),
  ]);

  if (!series) return null;
  if (mine) return { mySeriesId: mine.id };

  return {
    prefill: {
      workSeriesId: series.id,
      name: series.name,
      creator: series.creator ?? "",
      type: series.type,
      totalVolumes: series.totalVolumes ? String(series.totalVolumes) : "",
      coverUrl: shareableCoverUrl(series.coverUrl ?? series.works[0]?.coverUrl ?? null) ?? "",
      sourceKey: series.sourceKey ?? "",
    },
  };
}
