"use server";

import { joinCreators, parseCreators } from "@/lib/books/creators";
import { prisma } from "@/lib/services/prisma";
import { getApprovedUserId } from "@/lib/auth/session";
import { ContentType, ReadingStatus, ReleaseStatus } from "@/generated/prisma/enums";
import {
  cleanupStorage,
  createBookUploadUrl,
  deleteBookCover,
  deleteBookFile,
  uploadBookCover,
  verifyUploadedBookFile,
} from "@/lib/books/upload";
import { getStorageUsage, StorageLimitError } from "@/lib/books/quota";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { parsePageCount, parseRating } from "@/lib/books/labels";
import { parseNoteInput } from "@/lib/books/notes";
import { parseReadUrl } from "@/lib/books/readUrl";
import { parseIds } from "@/lib/shelves/rules";
import { getBookQuickViewData } from "@/lib/books/quickView";
import { finishedProgress } from "@/lib/reading/progress";
import { parseVolumeNumber } from "@/lib/series/rules";
import { supportsChapters } from "@/lib/chapters/rules";
import { checkSeriesSlot, isTakenVolumeError, TAKEN_VOLUME_ERROR } from "@/lib/series/server";
import { allowedCoverUrl } from "@/lib/books/covers";
import { isUploadedBookPath } from "@/lib/books/files";
import { linkBookToWork } from "@/lib/works/link";
import { parseExploreId, parseWorkSourceKey } from "@/lib/works/keys";

/*
 * Gera a URL assinada para o navegador enviar o arquivo do livro
 * direto ao R2. `bookId`: livro cujo arquivo será trocado (edição).
 *
 * Falta de espaço volta como `{ error }`, e não como exceção: em
 * produção o Next esconde a mensagem de erros lançados em Server Actions.
 */
export async function requestBookUpload(
  fileName: string,
  size: number,
  bookId?: number,
) {
  const userId = await getApprovedUserId();

  try {
    return await createBookUploadUrl(
      userId,
      String(fileName),
      Number(size),
      Number.isInteger(bookId) ? bookId : undefined,
    );
  } catch (error) {
    if (error instanceof StorageLimitError) {
      return { error: error.message };
    }

    throw error;
  }
}

export async function getBookQuickView(bookId: number) {
  const userId = await getApprovedUserId();

  if (!Number.isInteger(bookId) || bookId <= 0) return null;

  return getBookQuickViewData(userId, bookId);
}

export async function getMyStorageUsage() {
  const userId = await getApprovedUserId();

  return getStorageUsage(userId);
}

export async function createBook(formData: FormData) {
  const userId = await getApprovedUserId();

  const title = formData.get("title") as string;
  const creator = joinCreators(parseCreators(formData.get("creator") as string | null));

  const typeRaw = formData.get("type");
  const statusRaw = formData.get("status");

  const ratingRaw = formData.get("rating") as string;
  const firstNote = parseNoteInput({ text: formData.get("notes") ?? "", location: null });

  const coverUrlFromCatalog = allowedCoverUrl(formData.get("coverUrl"));

  const filePathRaw = formData.get("filePath");
  const cover = formData.get("cover");

  const pageCount = parsePageCount(formData.get("pageCount"));
  const readUrl = parseReadUrl(formData.get("readUrl")) ?? null;
  const isPrivate = formData.get("isPrivate") === "on";
  const sourceKey = parseWorkSourceKey(formData.get("sourceKey"));
  const workId = parseExploreId(formData.get("workId"));
  const wantsChapters = formData.get("trackBy") === "chapters";

  /* Prateleiras marcadas no cadastro: só as da pessoa. */
  const shelfIds = parseIds(formData.getAll("shelfIds").map(Number));
  const ownShelves = shelfIds.length
    ? await prisma.shelf.findMany({
        where: { id: { in: shelfIds }, userId },
        select: { id: true },
      })
    : [];

  if (!title || !creator) {
    throw new Error("Título e criador são obrigatórios");
  }

  /* Série escolhida: precisa ser da pessoa e o volume, livre; o livro segue o tipo dela. */
  const seriesIdRaw = Number(formData.get("seriesId"));
  const volumeNumber = parseVolumeNumber(formData.get("volumeNumber"));
  const seriesSlot =
    Number.isSafeInteger(seriesIdRaw) && seriesIdRaw > 0
      ? await checkSeriesSlot(userId, seriesIdRaw, volumeNumber)
      : null;

  /*
   * Volume ocupado (outra aba, por exemplo): volta como `{ error }` para a
   * mensagem chegar à pessoa, e o arquivo já enviado não fica órfão.
   */
  if (seriesSlot && "error" in seriesSlot) {
    if (typeof filePathRaw === "string" && isUploadedBookPath(filePathRaw, userId)) {
      await cleanupStorage([deleteBookFile(filePathRaw)]);
    }

    return { error: seriesSlot.error };
  }

  const status = Object.values(ReadingStatus).includes(
    statusRaw as ReadingStatus,
  )
    ? (statusRaw as ReadingStatus)
    : ReadingStatus.WANT_TO_READ;

  const type = seriesSlot?.series.type
    ?? (Object.values(ContentType).includes(typeRaw as ContentType) ? (typeRaw as ContentType) : ContentType.BOOK);

  /*
   * Arquivo é opcional: sem ele, o livro é lido fora do site e o
   * progresso é registrado à mão. Se veio, já foi enviado pelo navegador;
   * aqui só conferimos que ele existe no bucket. O formato vem da
   * extensão do arquivo.
   */
  const { filePath, format, fileSize } =
    typeof filePathRaw === "string" && filePathRaw
      ? await verifyUploadedBookFile(filePathRaw, userId)
      : { filePath: null, format: null, fileSize: null };

  let coverUrl: string | null = coverUrlFromCatalog;
  let coverPublicId: string | null = null;
  let createdId: number;

  /*
   * Upload da capa e criação do livro. Se algo falhar, remove o que já
   * foi enviado para não deixar arquivos órfãos no storage.
   */
  try {
    if (cover instanceof File && cover.size > 0) {
      const uploadedCover = await uploadBookCover(cover);

      coverUrl = uploadedCover.url;
      coverPublicId = uploadedCover.publicId;
    }

    ({ id: createdId } = await prisma.book.create({
      select: { id: true },
      data: {
        userId,

        title,
        creator,

        type,
        format,
        pageCount,

        status,
        isPrivate,

        /* Modo capítulo: só mangá/webtoon fora de série; a obra começa em andamento. */
        ...(wantsChapters && supportsChapters(type) && !seriesSlot
          ? { byChapters: true, releaseStatus: ReleaseStatus.ONGOING }
          : {}),

        seriesId: seriesSlot?.series.id ?? null,
        volumeNumber: seriesSlot ? volumeNumber : null,

        /*
         * Mesma regra da edição (updateBook): começar como "Lendo" marca
         * o início e como "Lido", o fim. Sem isso, livros criados já
         * nesses status ficavam sem data.
         */
        startedAt: status === ReadingStatus.READING ? new Date() : null,
        finishedAt: status === ReadingStatus.READ ? new Date() : null,

        rating: parseRating(ratingRaw),

        /* O campo Notas do cadastro vira a primeira nota (vazio: nenhuma). */
        ...("error" in firstNote ? {} : { notes: { create: { text: firstNote.text } } }),

        filePath,
        fileSize,
        readUrl,

        coverUrl,
        coverPublicId,
        progress: {
          create: status === ReadingStatus.READ ? finishedProgress(pageCount) : {},
        },

        shelves: {
          create: ownShelves.map((shelf) => ({ shelfId: shelf.id })),
        },
      },
    }));
  } catch (error) {
    const uploadedCoverPublicId = coverPublicId;

    await cleanupStorage([
      ...(filePath ? [deleteBookFile(filePath)] : []),
      ...(uploadedCoverPublicId ? [deleteBookCover(uploadedCoverPublicId)] : []),
    ]);

    if (isTakenVolumeError(error)) return { error: TAKEN_VOLUME_ERROR };

    throw error;
  }

  await linkBookToWork(createdId, { sourceKey, workId });

  revalidatePath("/");
  revalidatePath("/library");
  if (seriesSlot) revalidatePath(`/library/series/${seriesSlot.series.id}`);

  redirect("/library");
}
