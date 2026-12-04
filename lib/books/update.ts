import { ContentType, ReadingStatus, ReleaseStatus } from "@/generated/prisma/enums";
import { joinCreators, parseCreators } from "@/lib/books/creators";
import { parseRating } from "@/lib/books/labels";
import { parseReadUrl } from "@/lib/books/readUrl";
import {
  cleanupStorage,
  deleteBookCover,
  deleteBookFile,
  uploadBookCover,
  verifyUploadedBookFile,
} from "@/lib/books/upload";
import { prisma } from "@/lib/services/prisma";

import type { OwnBook } from "./own";

/*
 * Salvamento da página do livro (updateBook, em
 * app/(main)/library/[id]/actions.ts), em três passos: ler o formulário
 * (buildBookUpdate), pôr a capa e o arquivo novos (attachBookUploads) e
 * gravar trocando os arquivos (saveBookUpdate).
 */

type BookUpdate = Parameters<typeof prisma.book.update>[0]["data"];

/*
 * Campos do formulário viram os dados do livro. Livro de série segue o
 * tipo dela (o campo fica travado na página); o formato só muda com um
 * arquivo novo; começar a ler e terminar marcam as datas.
 */
export function buildBookUpdate(formData: FormData, current: OwnBook) {
  const statusRaw = formData.get("status");
  const typeRaw = formData.get("type");

  const status = Object.values(ReadingStatus).includes(statusRaw as ReadingStatus)
    ? (statusRaw as ReadingStatus)
    : ReadingStatus.WANT_TO_READ;
  const type = Object.values(ContentType).includes(typeRaw as ContentType) ? (typeRaw as ContentType) : null;

  const data: BookUpdate = {
    title: formData.get("title") as string,
    creator: joinCreators(parseCreators(formData.get("creator") as string | null)),
    status,
    type: current.seriesId ? current.type : (type ?? current.type),
    format: current.format,
    notes: (formData.get("notes") as string) || null,
    rating: parseRating(formData.get("rating") as string),
  };

  /*
   * "Acompanhar por" só vem em mangá/webtoon fora de série; sem o campo,
   * fica como está. Ligar o modo capítulo começa a obra em andamento.
   */
  const trackBy = formData.get("trackBy");

  if (trackBy === "chapters" || trackBy === "volumes") {
    data.byChapters = trackBy === "chapters";

    if (data.byChapters && !current.releaseStatus) {
      data.releaseStatus = ReleaseStatus.ONGOING;
    }
  }

  /*
   * Link para ler fora do site: só vem sem arquivo (o campo some com
   * ele). Vazio apaga; inválido mantém o que estava.
   */
  const readUrl = parseReadUrl(formData.get("readUrl"));

  if (readUrl !== undefined) data.readUrl = readUrl;

  if (status === ReadingStatus.READING && current.status !== ReadingStatus.READING && !current.startedAt) {
    data.startedAt = new Date();
  }

  if (status === ReadingStatus.READ && current.status !== ReadingStatus.READ) {
    data.finishedAt = new Date();
  }

  return data;
}

/* Capa e arquivo novos que já foram para o storage, para apagar se algo falhar. */
function newUploads(data: BookUpdate) {
  return [
    ...(typeof data.coverPublicId === "string" ? [deleteBookCover(data.coverPublicId)] : []),
    ...(typeof data.filePath === "string" ? [deleteBookFile(data.filePath)] : []),
  ];
}

/*
 * Capa nova: envia ao Cloudinary. Arquivo novo: o navegador já mandou
 * direto ao storage (caminho novo e único); aqui só confere, e o formato
 * muda de acordo com ele. Se a conferência falhar, a capa nova sai.
 */
export async function attachBookUploads(data: BookUpdate, formData: FormData, userId: string, bookId: number) {
  const cover = formData.get("cover");
  const filePath = formData.get("filePath");

  if (cover instanceof File && cover.size > 0) {
    const uploaded = await uploadBookCover(cover);

    data.coverUrl = uploaded.url;
    data.coverPublicId = uploaded.publicId;
  }

  if (typeof filePath === "string" && filePath) {
    try {
      /* O arquivo antigo será apagado: não conta no espaço usado. */
      const uploaded = await verifyUploadedBookFile(filePath, userId, bookId);

      data.filePath = uploaded.filePath;
      data.format = uploaded.format;
      data.fileSize = uploaded.fileSize;
    } catch (error) {
      await cleanupStorage(newUploads(data));
      throw error;
    }
  }
}

/*
 * Grava o livro. Se o banco falhar, apaga a capa e o arquivo novos; só
 * depois de ele apontar para os novos, apaga os antigos substituídos.
 */
export async function saveBookUpdate(current: OwnBook, data: BookUpdate) {
  try {
    await prisma.book.update({ where: { id: current.id }, data });
  } catch (error) {
    await cleanupStorage(newUploads(data));
    throw error;
  }

  await cleanupStorage([
    ...(data.coverPublicId && current.coverPublicId ? [deleteBookCover(current.coverPublicId)] : []),
    ...(typeof data.filePath === "string" && current.filePath && current.filePath !== data.filePath
      ? [deleteBookFile(current.filePath)]
      : []),
  ]);
}
