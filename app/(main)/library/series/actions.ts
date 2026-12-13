"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { joinCreators, parseCreators } from "@/lib/books/creators";
import { ContentType, ReadingStatus } from "@/generated/prisma/enums";
import { getApprovedUserId } from "@/lib/auth/session";
import { allowedCoverUrl } from "@/lib/books/covers";
import { findSpineColor } from "@/lib/books/spineColors";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "@/lib/books/upload";
import { finishedProgress } from "@/lib/reading/progress";
import { isTakenVolumeError } from "@/lib/series/server";
import {
  batchEditHref,
  encodeBatchVolumes,
  parseStatusBands,
  parseVolumeSpans,
  statusForVolume,
  volumesFromSpans,
} from "@/lib/series/batch";
import {
  MAX_VOLUMES_PER_BATCH,
  parseSeriesName,
  parseTotalVolumes,
  parseVolumeNumber,
} from "@/lib/series/rules";
import { parseVolumeNames, renameSeriesInTitle, TITLE_PATTERN_MAX, volumeTitle } from "@/lib/series/titles";
import { prisma } from "@/lib/services/prisma";
import { parseIds } from "@/lib/shelves/rules";
import { linkBookToWork, linkSeriesToWorks, refreshWorks } from "@/lib/works/link";
import { parseExploreId, parseSeriesSourceKey } from "@/lib/works/keys";
import { revalidateLibrary } from "@/lib/series/revalidate";

/*
 * Actions da série: cadastro em lote, editar e apagar. Livros entrando
 * e saindo dela ficam em bookActions.ts; os volumes do lote (pular,
 * trocar, capas), em batchActions.ts.
 */

/* Capas do catálogo por volume, vindas do cadastro em lote (JSON {"3": url}); só as de domínios aceitos. */
function parseVolumeCovers(value: FormDataEntryValue | null) {
  const covers = new Map<number, string>();

  try {
    const raw: unknown = JSON.parse(String(value ?? "{}"));

    if (raw && typeof raw === "object") {
      for (const [key, url] of Object.entries(raw).slice(0, MAX_VOLUMES_PER_BATCH)) {
        const volume = parseVolumeNumber(key);
        const cover = allowedCoverUrl(url);

        if (volume !== null && cover) covers.set(volume, cover);
      }
    }
  } catch {
    /* JSON inválido: os volumes ficam com a capa da série. */
  }

  return covers;
}

/*
 * Cadastro em lote: cria a série (ou usa uma existente, `seriesId`) e um
 * livro por volume do intervalo, com o status das faixas. Volumes que a
 * série já tem ficam de fora (com `empty`, só a série nova, sem volumes).
 * Devolve `{ error }` em vez de lançar (em
 * produção a mensagem de erro lançado não chega ao navegador).
 */
export async function createSeriesVolumes(formData: FormData) {
  const userId = await getApprovedUserId();

  const existingId = Number(formData.get("seriesId"));
  const existing = Number.isSafeInteger(existingId) && existingId > 0
    ? await prisma.series.findFirst({
        where: { id: existingId, userId },
        include: { books: { select: { volumeNumber: true } } },
      })
    : null;

  if (formData.get("seriesId") && !existing) return { error: "Série não encontrada." };

  const name = existing?.name ?? parseSeriesName(formData.get("name"));
  const creator = existing ? existing.creator : joinCreators(parseCreators(String(formData.get("creator") ?? "")));
  const typeRaw = formData.get("type");
  const type = existing?.type
    ?? (Object.values(ContentType).includes(typeRaw as ContentType) ? (typeRaw as ContentType) : ContentType.BOOK);

  if (!name) return { error: "Dê um nome para a série." };
  if (!creator) return { error: "Informe o autor." };

  /* Série nova sem volumes (quantidade 0), como o "+ Série na estante" do Explorar. */
  if (formData.get("empty") === "1") {
    if (existing) return { error: "Escolha pelo menos um volume." };

    const created = await prisma.series.create({
      data: { userId, name, creator, type, totalVolumes: parseTotalVolumes(formData.get("totalVolumes")) },
      select: { id: true },
    });

    await linkSeriesToWorks(created.id, {
      sourceKey: parseSeriesSourceKey(formData.get("sourceKey")),
      workSeriesId: parseExploreId(formData.get("workSeriesId")),
    });

    revalidateLibrary(created.id);
    redirect(`/library/series/${created.id}`);
  }

  const spans = formData.has("spans")
    ? parseVolumeSpans(formData.get("spans"))
    : [{ first: Number(formData.get("first")), last: Number(formData.get("last")) }];
  const wanted = volumesFromSpans(spans);
  const owned = new Set(existing?.books.map((book) => book.volumeNumber) ?? []);
  const volumes = wanted.filter((volume) => !owned.has(volume));

  if (wanted.length === 0) return { error: "Confira os intervalos de volumes." };
  if (volumes.length === 0) return { error: "A série já tem todos esses volumes." };
  if (volumes.length > MAX_VOLUMES_PER_BATCH) {
    return { error: `Dá para adicionar até ${MAX_VOLUMES_PER_BATCH} volumes de uma vez.` };
  }

  const pattern = String(formData.get("titlePattern") ?? "").slice(0, TITLE_PATTERN_MAX);
  const bands = parseStatusBands(formData.get("bands"));
  const coverUrl = allowedCoverUrl(formData.get("coverUrl"));
  const volumeCovers = parseVolumeCovers(formData.get("volumeCovers"));
  const volumeNames = parseVolumeNames(formData.get("volumeNames"));
  const isPrivate = formData.get("isPrivate") === "on";

  const shelfIds = parseIds(formData.getAll("shelfIds").map(Number));
  const ownShelves = shelfIds.length
    ? await prisma.shelf.findMany({ where: { id: { in: shelfIds }, userId }, select: { id: true } })
    : [];

  /*
   * Um milissegundo a menos por volume: em "Mais recentes" a série
   * aparece em ordem (1, 2, 3...) e não ao contrário.
   */
  const now = Date.now();
  const books = volumes.map((volume, index) => {
    const status = statusForVolume(bands, volume);

    return {
      userId,
      volumeNumber: volume,
      title: volumeTitle(pattern, name, volume, volumeNames.get(volume)),
      creator,
      type,
      status,
      isPrivate,
      coverUrl: volumeCovers.get(volume) ?? coverUrl,
      createdAt: new Date(now - index),
      startedAt: status === ReadingStatus.READING ? new Date() : null,
      finishedAt: status === ReadingStatus.READ ? new Date() : null,
      progress: { create: status === ReadingStatus.READ ? finishedProgress(null) : {} },
      shelves: { create: ownShelves.map((shelf) => ({ shelfId: shelf.id })) },
    };
  });

  const knownVolumes = Math.max(existing?.knownVolumes ?? 0, Math.floor(volumes[volumes.length - 1]));

  /* Série e volumes numa escrita só: se algo falhar, não sobra série vazia. */
  let series: { id: number };

  try {
    series = existing
      ? await prisma.series.update({ where: { id: existing.id }, data: { knownVolumes, books: { create: books } }, select: { id: true } })
      : await prisma.series.create({
          data: {
            userId,
            name,
            creator,
            type,
            totalVolumes: parseTotalVolumes(formData.get("totalVolumes")),
            knownVolumes,
            books: { create: books },
          },
          select: { id: true },
        });
  } catch (error) {
    /* Outra aba criou um desses volumes depois da conferência acima. */
    if (isTakenVolumeError(error)) return { error: "A série já tem algum desses volumes. Confira o intervalo." };
    throw error;
  }

  await linkSeriesToWorks(series.id, {
    sourceKey: parseSeriesSourceKey(formData.get("sourceKey")),
    workSeriesId: parseExploreId(formData.get("workSeriesId")),
  });

  const firstCreated = await prisma.book.findFirst({
    where: { seriesId: series.id, volumeNumber: volumes[0] },
    select: { id: true },
  });

  revalidateLibrary(series.id);

  /* Abre o primeiro volume novo para completar um por um (dá para pular). */
  if (!firstCreated) redirect(`/library/series/${series.id}`);
  redirect(batchEditHref(firstCreated.id, series.id, encodeBatchVolumes(volumes)));
}

/*
 * Edita nome, autor, tipo e total da série. Os volumes acompanham: o tipo
 * muda em todos; o autor, nos que tinham o autor antigo; e, com
 * `renameVolumes`, o nome antigo é trocado pelo novo nos títulos.
 */
export async function updateSeries(value: {
  id: unknown;
  name: unknown;
  creator: unknown;
  type: unknown;
  totalVolumes: unknown;
  renameVolumes: unknown;
}) {
  const userId = await getApprovedUserId();
  const id = Number(value.id);

  const series = Number.isSafeInteger(id)
    ? await prisma.series.findFirst({
        where: { id, userId },
        include: { books: { select: { id: true, title: true, creator: true } } },
      })
    : null;

  if (!series) return { error: "Série não encontrada." };

  const name = parseSeriesName(value.name);
  const creator = typeof value.creator === "string" ? (joinCreators(parseCreators(value.creator)) ?? "") : "";

  if (!name) return { error: "Dê um nome para a série." };
  if (!creator) return { error: "Informe o autor." };
  if (!Object.values(ContentType).includes(value.type as ContentType)) {
    return { error: "Escolha o tipo." };
  }

  const type = value.type as ContentType;
  const renameVolumes = value.renameVolumes === true && name !== series.name;

  const bookUpdates = series.books.flatMap((book) => {
    const title = renameVolumes ? renameSeriesInTitle(book.title, series.name, name) : book.title;
    const bookCreator = book.creator === series.creator || !book.creator ? creator : book.creator;

    return title !== book.title || bookCreator !== book.creator
      ? [prisma.book.update({ where: { id: book.id }, data: { title, creator: bookCreator } })]
      : [];
  });

  await prisma.$transaction([
    prisma.series.update({
      where: { id: series.id },
      data: { name, creator, type, totalVolumes: parseTotalVolumes(value.totalVolumes) },
    }),
    prisma.book.updateMany({ where: { seriesId: series.id, userId }, data: { type } }),
    ...bookUpdates,
  ]);

  /* Nome ou tipo novos podem ser outra série no Explorar. */
  await linkSeriesToWorks(series.id, { rematch: name !== series.name || type !== series.type });
  revalidateLibrary(series.id);
  revalidatePath("/library/series");

  return {};
}

/*
 * Cor da lombada de todos os volumes da série (id de SPINE_COLORS; null
 * volta à automática). A cor própria de cada volume fica guardada e volta
 * se ele sair da série.
 */
export async function setSeriesSpineColor(id: number, color: string | null) {
  const userId = await getApprovedUserId();
  const spineColor = color === null ? null : findSpineColor(color)?.id;

  if (spineColor === undefined) return { error: "Cor inválida." };

  const { count } = await prisma.series.updateMany({
    where: { id, userId },
    data: { spineColor },
  });

  if (count === 0) return { error: "Série não encontrada." };

  revalidateLibrary(id);
  revalidatePath("/u/[username]", "page");

  return {};
}

/*
 * Apaga a série. Com `withVolumes`, apaga também os livros dela (com os
 * arquivos no R2 e as capas enviadas); sem, só desfaz o agrupamento e os
 * volumes continuam na estante.
 */
export async function deleteSeries(formData: FormData) {
  const userId = await getApprovedUserId();
  const id = Number(formData.get("id"));
  const withVolumes = formData.get("withVolumes") === "on";

  if (!Number.isSafeInteger(id)) redirect("/library");

  /* A série compartilhada perde esta: o nome e o autor dela são recalculados no fim. */
  const series = await prisma.series.findFirst({ where: { id, userId }, select: { workSeriesId: true } });

  if (withVolumes) {
    const books = await prisma.book.findMany({
      where: { seriesId: id, userId },
      select: { filePath: true, coverPublicId: true, workId: true },
    });

    await prisma.$transaction([
      prisma.book.deleteMany({ where: { seriesId: id, userId } }),
      prisma.series.deleteMany({ where: { id, userId } }),
    ]);
    await refreshWorks(books.map((book) => book.workId), [series?.workSeriesId]);

    /* O banco já não aponta para eles; falha ao apagar só vai para o log. */
    await cleanupStorage(
      books.flatMap((book) => [
        ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
        ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
      ]),
    );
  } else {
    const volumes = await prisma.book.findMany({ where: { seriesId: id, userId }, select: { id: true } });

    await prisma.$transaction([
      prisma.book.updateMany({ where: { seriesId: id, userId }, data: { volumeNumber: null } }),
      prisma.series.deleteMany({ where: { id, userId } }),
    ]);

    /* Os volumes saem da série compartilhada e viram obras soltas (deixam de contar nela). */
    for (const volume of volumes) await linkBookToWork(volume.id, { leftSeries: true });
    await refreshWorks([], [series?.workSeriesId]);
  }

  revalidateLibrary();
  redirect("/library");
}
