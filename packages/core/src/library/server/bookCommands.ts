import { prisma } from "@rainbound/db";
import { ContentType, ReadingStatus, ReleaseStatus } from "@rainbound/db/enums";

import { supportsChapters } from "../../chapters/rules";
import { deleteBookActivitySocial } from "../../social/server/activitySocial";
import { finishedProgress } from "../../reading/server/progress";
import { parseVolumeNumber } from "../../series/rules";
import { checkSeriesSlot, isTakenVolumeError, TAKEN_VOLUME_ERROR } from "../../series/server/series";
import { parseIds } from "../../shelves/rules";
import { parseExploreId, parseWorkSourceKey } from "../../common/keys";
import { linkBookToWork, refreshBookWorks } from "../../works/server/link";
import { allowedCoverUrl } from "../../books/covers";
import { joinCreators, parseCreators } from "../../books/creators";
import { isUploadedBookPath } from "../../books/files";
import { parsePageCount, parseRating } from "../../books/labels";
import { parseNoteInput } from "../../books/notes";
import { findOwnBook } from "../../books/server/own";
import { parseReadUrl } from "../../books/readUrl";
import {
  cleanupStorage,
  deleteBookCover,
  deleteBookFile,
  uploadBookCover,
  verifyUploadedBookFile,
} from "../../books/server/upload";

/*
 * Casos de uso do livro, chamados pela API (apps/api). Recebem o id de quem
 * já foi autenticado e aprovado; não sabem nada de HTTP, cookies ou cache
 * de página (quem chama revalida).
 */

export type CreateBookResult = { id: number; seriesId: number | null } | { error: string };

/*
 * Cadastro a partir dos campos do formulário (FormData: o do site ou o
 * multipart da API, com a capa como arquivo). Erro de regra (volume
 * ocupado, campos obrigatórios) volta como `{ error }`.
 */
export async function createBookFromForm(userId: string, formData: FormData): Promise<CreateBookResult> {
  const title = String(formData.get("title") ?? "").trim();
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

  if (!title || !creator) {
    return { error: "Título e criador são obrigatórios" };
  }

  /* Prateleiras marcadas no cadastro: só as da pessoa. */
  const shelfIds = parseIds(formData.getAll("shelfIds").map(Number));
  const ownShelves = shelfIds.length
    ? await prisma.shelf.findMany({
        where: { id: { in: shelfIds }, userId },
        select: { id: true },
      })
    : [];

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

    return { error: seriesSlot.error ?? TAKEN_VOLUME_ERROR };
  }

  const status = Object.values(ReadingStatus).includes(statusRaw as ReadingStatus)
    ? (statusRaw as ReadingStatus)
    : ReadingStatus.WANT_TO_READ;

  const type =
    seriesSlot?.series.type ??
    (Object.values(ContentType).includes(typeRaw as ContentType) ? (typeRaw as ContentType) : ContentType.BOOK);

  /*
   * Arquivo é opcional: sem ele, o livro é lido fora do site e o
   * progresso é registrado à mão. Se veio, já foi enviado pelo cliente;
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
         * o início e como "Lido", o fim.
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

  return { id: createdId, seriesId: seriesSlot?.series.id ?? null };
}

/*
 * Apaga o livro da pessoa (NotFoundError se não for dela), as curtidas e
 * os comentários da atividade dele, e recalcula a obra no Explorar. O
 * arquivo e a capa saem do storage depois: falha ali não desfaz a exclusão.
 */
export async function deleteOwnBook(userId: string, bookId: number) {
  const book = await findOwnBook(bookId, userId);

  await prisma.book.delete({ where: { id: book.id } });
  await deleteBookActivitySocial(book.id);
  await refreshBookWorks(book);

  await cleanupStorage([
    ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
    ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
  ]);

  return { id: book.id, seriesId: book.seriesId };
}
