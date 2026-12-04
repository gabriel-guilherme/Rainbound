"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { joinCreators, parseCreators } from "@/lib/books/creators";
import { ContentType, ReadingStatus } from "@/generated/prisma/enums";
import { getApprovedUserId } from "@/lib/auth/session";
import { allowedCoverUrl } from "@/lib/books/covers";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "@/lib/books/upload";
import { finishedProgress } from "@/lib/reading/progress";
import {
  checkSeriesSlot,
  isTakenVolumeError,
  listSeriesCandidates,
  listSeriesSlots,
  TAKEN_VOLUME_ERROR,
} from "@/lib/series/server";
import {
  batchEditHref,
  formatVolumeNumber,
  MAX_VOLUMES_PER_BATCH,
  parseSeriesName,
  parseVolumeNumber,
  parseStatusBands,
  parseTotalVolumes,
  statusForVolume,
  TITLE_PATTERN_MAX,
  volumeRange,
  volumeTitle,
} from "@/lib/series/rules";
import { prisma } from "@/lib/services/prisma";
import { parseIds } from "@/lib/shelves/rules";
import { linkSeriesToWorks, syncUserWorks } from "@/lib/works/link";
import { parseExploreId, parseSeriesSourceKey } from "@/lib/works/keys";

function revalidateLibrary(seriesId?: number) {
  revalidatePath("/");
  revalidatePath("/library");
  if (seriesId) revalidatePath(`/library/series/${seriesId}`);
}

/*
 * Cadastro em lote: cria a série (ou usa uma existente, `seriesId`) e um
 * livro por volume do intervalo, com o status das faixas. Volumes que a
 * série já tem ficam de fora. Devolve `{ error }` em vez de lançar (em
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

  const first = Number(formData.get("first"));
  const last = Number(formData.get("last"));
  const owned = new Set(existing?.books.map((book) => book.volumeNumber) ?? []);
  const volumes = volumeRange(first, last).filter((volume) => !owned.has(volume));

  if (volumeRange(first, last).length === 0) return { error: "Confira o intervalo de volumes." };
  if (volumes.length === 0) return { error: "A série já tem todos esses volumes." };
  if (volumes.length > MAX_VOLUMES_PER_BATCH) {
    return { error: `Dá para adicionar até ${MAX_VOLUMES_PER_BATCH} volumes de uma vez.` };
  }

  const pattern = String(formData.get("titlePattern") ?? "").slice(0, TITLE_PATTERN_MAX);
  const bands = parseStatusBands(formData.get("bands"));
  const coverUrl = allowedCoverUrl(formData.get("coverUrl"));
  const volumeCovers = parseVolumeCovers(formData.get("volumeCovers"));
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
      title: volumeTitle(pattern, name, volume),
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
  redirect(batchEditHref(firstCreated.id, series.id, volumes[0], volumes[volumes.length - 1]));
}

export async function listMySeriesSlots() {
  const userId = await getApprovedUserId();

  return listSeriesSlots(userId);
}

export async function listMySeriesCandidates(seriesId: number) {
  const userId = await getApprovedUserId();

  return (await listSeriesCandidates(userId, seriesId)) ?? [];
}

/*
 * "Adicionar volumes" na página da série: põe de uma vez livros que a pessoa já
 * tem, cada um no volume escolhido. Só livros fora de série; os números
 * não podem repetir nem estar ocupados. Tudo ou nada.
 */
export async function addBooksToSeries(seriesId: number, entries: { bookId: number; volume: unknown }[]) {
  const userId = await getApprovedUserId();

  const series = Number.isSafeInteger(seriesId)
    ? await prisma.series.findFirst({
        where: { id: seriesId, userId },
        select: { id: true, type: true, books: { select: { volumeNumber: true } } },
      })
    : null;

  if (!series) return { error: "Série não encontrada." };
  if (entries.length === 0) return { error: "Escolha pelo menos um livro." };
  if (entries.length > MAX_VOLUMES_PER_BATCH) {
    return { error: `Dá para adicionar até ${MAX_VOLUMES_PER_BATCH} livros de uma vez.` };
  }

  const taken = new Set(series.books.map((book) => book.volumeNumber));
  const parsed: { bookId: number; volumeNumber: number }[] = [];

  for (const entry of entries) {
    const volumeNumber = parseVolumeNumber(entry.volume);

    if (volumeNumber === null) return { error: "Todo livro escolhido precisa de um número de volume." };
    if (taken.has(volumeNumber)) return { error: `O volume ${formatVolumeNumber(volumeNumber)} já está ocupado.` };

    taken.add(volumeNumber);
    parsed.push({ bookId: Number(entry.bookId), volumeNumber });
  }

  const ownBooks = await prisma.book.count({
    where: { id: { in: parsed.map((entry) => entry.bookId) }, userId, seriesId: null },
  });

  if (ownBooks !== new Set(parsed.map((entry) => entry.bookId)).size || ownBooks !== parsed.length) {
    return { error: "Algum desses livros não está mais disponível. Abra a janela de novo." };
  }

  try {
    await prisma.$transaction(
      parsed.map((entry) =>
        prisma.book.update({
          where: { id: entry.bookId },
          data: { seriesId: series.id, volumeNumber: entry.volumeNumber, type: series.type },
        }),
      ),
    );
  } catch (error) {
    if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };
    throw error;
  }

  await syncUserWorks(userId);
  revalidateLibrary(series.id);

  return {};
}

/*
 * Põe o livro numa série, no volume escolhido (o livro passa a ter o tipo
 * da série), ou tira da série com `seriesId` null.
 */
export async function setBookSeries(bookId: number, seriesId: number | null, volume: unknown) {
  const userId = await getApprovedUserId();

  const book = Number.isSafeInteger(bookId)
    ? await prisma.book.findFirst({ where: { id: bookId, userId }, select: { id: true, seriesId: true } })
    : null;

  if (!book) return { error: "Livro não encontrado." };

  if (seriesId === null) {
    await prisma.book.update({ where: { id: book.id }, data: { seriesId: null, volumeNumber: null } });
  } else {
    const volumeNumber = parseVolumeNumber(volume);

    if (volumeNumber === null) return { error: "Escolha o número do volume." };

    const checked = await checkSeriesSlot(userId, seriesId, volumeNumber, book.id);

    if ("error" in checked) return { error: checked.error };

    try {
      await prisma.book.update({
        where: { id: book.id },
        data: { seriesId, volumeNumber, type: checked.series.type },
      });
    } catch (error) {
      if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };
      throw error;
    }
  }

  await syncUserWorks(userId);
  revalidateLibrary(seriesId ?? undefined);
  if (book.seriesId && book.seriesId !== seriesId) revalidatePath(`/library/series/${book.seriesId}`);
  revalidatePath(`/library/${book.id}`);

  return {};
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
    /* Só troca o nome no começo do título ("It" não vira outra coisa no meio de uma palavra). */
    const title = renameVolumes && book.title.startsWith(series.name) ? name + book.title.slice(series.name.length) : book.title;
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
 * Apaga a série. Com `withVolumes`, apaga também os livros dela (com os
 * arquivos no R2 e as capas enviadas); sem, só desfaz o agrupamento e os
 * volumes continuam na estante.
 */
export async function deleteSeries(formData: FormData) {
  const userId = await getApprovedUserId();
  const id = Number(formData.get("id"));
  const withVolumes = formData.get("withVolumes") === "on";

  if (!Number.isSafeInteger(id)) redirect("/library");

  if (withVolumes) {
    const books = await prisma.book.findMany({
      where: { seriesId: id, userId },
      select: { filePath: true, coverPublicId: true },
    });

    await prisma.$transaction([
      prisma.book.deleteMany({ where: { seriesId: id, userId } }),
      prisma.series.deleteMany({ where: { id, userId } }),
    ]);

    /* O banco já não aponta para eles; falha ao apagar só vai para o log. */
    await cleanupStorage(
      books.flatMap((book) => [
        ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
        ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
      ]),
    );
  } else {
    await prisma.$transaction([
      prisma.book.updateMany({ where: { seriesId: id, userId }, data: { volumeNumber: null } }),
      prisma.series.deleteMany({ where: { id, userId } }),
    ]);

    /* Os volumes saem da série compartilhada e viram obras soltas. */
    await syncUserWorks(userId);
  }

  revalidateLibrary();
  redirect("/library");
}

/*
 * "Pular" na edição em sequência do lote: tira o volume da estante (o
 * espaço dele na série fica vazio) e segue para o próximo do intervalo,
 * ou para a página da série se era o último.
 */
export async function skipBatchVolume(formData: FormData) {
  const userId = await getApprovedUserId();
  const bookId = Number(formData.get("bookId"));
  const seriesId = Number(formData.get("seriesId"));
  const from = Number(formData.get("from"));
  const to = Number(formData.get("to"));

  if (!Number.isSafeInteger(bookId) || !Number.isSafeInteger(seriesId)) redirect("/library");

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId, seriesId },
    select: { id: true, volumeNumber: true, filePath: true, coverPublicId: true },
  });

  if (!book) redirect(`/library/series/${seriesId}`);

  const next = Number.isFinite(from) && Number.isFinite(to) && book.volumeNumber != null
    ? await prisma.book.findFirst({
        where: { userId, seriesId, volumeNumber: { gt: book.volumeNumber, lte: to } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      })
    : null;

  await prisma.book.delete({ where: { id: book.id } });

  /* O banco já não aponta para eles; falha ao apagar só vai para o log. */
  await cleanupStorage([
    ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
    ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
  ]);

  revalidateLibrary(seriesId);
  redirect(next ? batchEditHref(next.id, seriesId, from, to) : `/library/series/${seriesId}`);
}

/*
 * "Da estante" na edição em sequência do lote: um livro que a pessoa já
 * tem (fora de série) ocupa o espaço do volume criado pelo lote, que sai.
 * Depois segue para o próximo volume do intervalo, como o "Pular".
 */
export async function replaceBatchVolume(
  batch: { bookId: number; seriesId: number; from: number; to: number },
  pickedId: number,
) {
  const userId = await getApprovedUserId();
  const { seriesId, from, to } = batch;

  const [placeholder, picked, series] = await Promise.all([
    prisma.book.findFirst({
      where: { id: batch.bookId, userId, seriesId },
      select: { id: true, volumeNumber: true, filePath: true, coverPublicId: true },
    }),
    prisma.book.findFirst({ where: { id: pickedId, userId, seriesId: null }, select: { id: true } }),
    prisma.series.findFirst({ where: { id: seriesId, userId }, select: { type: true } }),
  ]);

  if (!placeholder || placeholder.volumeNumber === null || !series) return { error: "Esse volume não está mais na série." };
  if (!picked) return { error: "Esse livro não está mais disponível. Abra a janela de novo." };

  const volumeNumber = placeholder.volumeNumber;

  /* Na ordem: o volume do lote sai antes, para o número ficar livre. */
  await prisma.$transaction([
    prisma.book.delete({ where: { id: placeholder.id } }),
    prisma.book.update({ where: { id: picked.id }, data: { seriesId, volumeNumber, type: series.type } }),
  ]);

  await cleanupStorage([
    ...(placeholder.filePath ? [deleteBookFile(placeholder.filePath)] : []),
    ...(placeholder.coverPublicId ? [deleteBookCover(placeholder.coverPublicId)] : []),
  ]);
  await syncUserWorks(userId);

  const next = Number.isFinite(to)
    ? await prisma.book.findFirst({
        where: { userId, seriesId, volumeNumber: { gt: volumeNumber, lte: to } },
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        select: { id: true },
      })
    : null;

  revalidateLibrary(seriesId);
  redirect(next ? batchEditHref(next.id, seriesId, from, to) : `/library/series/${seriesId}`);
}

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
 * "Buscar capas" da página da série: põe a capa achada em cada volume
 * escolhido. Só volumes da série sem capa enviada (essa é da pessoa e
 * mora no Cloudinary); tudo ou nada.
 */
export async function setVolumeCovers(
  seriesId: number,
  entries: { bookId: number; coverUrl: string }[],
): Promise<{ error?: string }> {
  const userId = await getApprovedUserId();

  if (!Number.isSafeInteger(seriesId)) return { error: "Série não encontrada." };
  if (entries.length === 0) return { error: "Escolha pelo menos uma capa." };
  if (entries.length > MAX_VOLUMES_PER_BATCH * 10) return { error: "Capas demais de uma vez." };

  const parsed = entries.map((entry) => ({ bookId: Number(entry.bookId), coverUrl: allowedCoverUrl(entry.coverUrl) }));

  if (parsed.some((entry) => !Number.isSafeInteger(entry.bookId) || !entry.coverUrl)) {
    return { error: "Alguma capa não é válida." };
  }

  const ids = [...new Set(parsed.map((entry) => entry.bookId))];
  const allowed = await prisma.book.count({
    where: { id: { in: ids }, userId, seriesId, coverPublicId: null },
  });

  if (allowed !== ids.length || ids.length !== parsed.length) {
    return { error: "Algum volume mudou. Abra a janela de novo." };
  }

  await prisma.$transaction(
    parsed.map((entry) =>
      prisma.book.update({ where: { id: entry.bookId }, data: { coverUrl: entry.coverUrl } }),
    ),
  );

  revalidateLibrary(seriesId);

  return {};
}
