"use server";

import { revalidatePath } from "next/cache";

import { ReadingStatus } from "@/generated/prisma/enums";
import { getApprovedUserId } from "@/lib/auth/session";
import { shareableCoverUrl } from "@/lib/books/covers";
import { formatVolumeNumber, parseVolumeNumber } from "@/lib/series/rules";
import { checkSeriesSlot, isTakenVolumeError, TAKEN_VOLUME_ERROR } from "@/lib/series/server";
import { prisma } from "@/lib/services/prisma";
import { parseExploreId } from "@/lib/works/keys";
import { linkBookToWork } from "@/lib/works/link";
import { seriesHref, workHref } from "@/lib/works/rules";

/*
 * Atalhos do Explorar para pôr na estante, sem passar pelo cadastro (que
 * continua como "Ajustar antes"). Tudo entra em "Quero ler", ligado à
 * obra ou série compartilhada, só com capa de catálogo. Erros voltam como
 * { error } para o botão mostrar (os lançados somem em produção).
 */
export type ShelfActionState = { error?: string };

function revalidateShelf(paths: string[]) {
  revalidatePath("/");
  revalidatePath("/library", "layout");
  revalidatePath("/explorar");
  for (const path of paths) revalidatePath(path);
}

/*
 * A série da pessoa ligada a uma série compartilhada; sem ela, cria uma
 * (sem volumes, com o total quando conhecido), já ligada.
 */
async function ensureMySeries(userId: string, workSeriesId: number) {
  const mine = await prisma.series.findFirst({ where: { userId, workSeriesId }, select: { id: true } });

  if (mine) return mine.id;

  const shared = await prisma.workSeries.findUnique({
    where: { id: workSeriesId },
    select: { name: true, creator: true, type: true, totalVolumes: true },
  });

  if (!shared) return null;

  const created = await prisma.series.create({
    data: { userId, ...shared, workSeriesId },
    select: { id: true },
  });

  return created.id;
}

/*
 * "Quero ler": põe a obra na estante. Num volume de série, ele entra na
 * série da pessoa (criada se ela não tem), no número dele; número já
 * ocupado volta como aviso. Se a pessoa já tem a obra, não duplica.
 */
export async function addWorkToShelf(_previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  const userId = await getApprovedUserId();
  const workId = parseExploreId(formData.get("workId"));

  if (!workId) return { error: "Obra não encontrada." };

  const [work, existing] = await Promise.all([
    prisma.work.findUnique({
      where: { id: workId },
      select: { id: true, title: true, creator: true, type: true, coverUrl: true, seriesId: true, volumeNumber: true },
    }),
    prisma.book.findFirst({ where: { userId, workId }, select: { id: true } }),
  ]);

  if (!work) return { error: "Obra não encontrada." };
  if (existing) return {};

  const mySeriesId =
    work.seriesId !== null && work.volumeNumber !== null ? await ensureMySeries(userId, work.seriesId) : null;

  try {
    await prisma.book.create({
      data: {
        userId,
        workId: work.id,
        title: work.title,
        creator: work.creator,
        type: work.type,
        coverUrl: shareableCoverUrl(work.coverUrl),
        status: ReadingStatus.WANT_TO_READ,
        seriesId: mySeriesId,
        volumeNumber: mySeriesId ? work.volumeNumber : null,
        progress: { create: {} },
      },
    });
  } catch (error) {
    if (isTakenVolumeError(error) && work.volumeNumber !== null) {
      return { error: `O volume ${formatVolumeNumber(work.volumeNumber)} já está ocupado na sua série.` };
    }
    throw error;
  }

  revalidateShelf([workHref(work.id), ...(work.seriesId ? [seriesHref(work.seriesId)] : [])]);

  return {};
}

/*
 * "+ Série na estante": cria a série da pessoa ligada à compartilhada, sem
 * volumes (os espaços vazios aparecem na página da série para preencher).
 */
export async function addSeriesToShelf(_previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  const userId = await getApprovedUserId();
  const workSeriesId = parseExploreId(formData.get("workSeriesId"));

  if (!workSeriesId) return { error: "Série não encontrada." };

  const created = await ensureMySeries(userId, workSeriesId);

  if (!created) return { error: "Série não encontrada." };

  revalidateShelf([seriesHref(workSeriesId)]);

  return {};
}

/*
 * "Adicionar a uma série" (página de um volume): põe o volume numa série
 * que a pessoa escolhe, no número escolhido, em "Quero ler". Se a série
 * dela ainda não está ligada a nenhuma do Explorar, passa a ficar ligada à
 * deste volume. Número ocupado volta como aviso.
 */
export async function addWorkToMySeries(_previous: ShelfActionState, formData: FormData): Promise<ShelfActionState> {
  const userId = await getApprovedUserId();
  const workId = parseExploreId(formData.get("workId"));
  const seriesId = parseExploreId(formData.get("seriesId"));
  const volumeNumber = parseVolumeNumber(formData.get("volumeNumber"));

  if (!workId) return { error: "Obra não encontrada." };
  if (!seriesId) return { error: "Escolha uma série." };
  if (volumeNumber === null) return { error: "Escolha o número do volume." };

  const [work, slot] = await Promise.all([
    prisma.work.findUnique({
      where: { id: workId },
      select: { id: true, title: true, creator: true, coverUrl: true, seriesId: true },
    }),
    checkSeriesSlot(userId, seriesId, volumeNumber),
  ]);

  if (!work) return { error: "Obra não encontrada." };
  if ("error" in slot) return { error: slot.error };

  let createdId: number;

  try {
    ({ id: createdId } = await prisma.book.create({
      select: { id: true },
      data: {
        userId,
        workId: work.id,
        title: work.title,
        creator: work.creator,
        type: slot.series.type,
        coverUrl: shareableCoverUrl(work.coverUrl),
        status: ReadingStatus.WANT_TO_READ,
        seriesId,
        volumeNumber,
        progress: { create: {} },
      },
    }));
  } catch (error) {
    if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };
    throw error;
  }

  if (work.seriesId) {
    await prisma.series.updateMany({
      where: { id: seriesId, userId, workSeriesId: null },
      data: { workSeriesId: work.seriesId },
    });
  }

  /* Na série ligada, o volume vira a obra daquele número (pode ser outra, se o número mudou). */
  await linkBookToWork(createdId, {});

  revalidateShelf([workHref(work.id), `/library/series/${seriesId}`, ...(work.seriesId ? [seriesHref(work.seriesId)] : [])]);

  return {};
}
