"use server";

import { joinCreators, parseCreators } from "@/lib/books/creators";
import { ContentType, ReadingStatus, ReleaseStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/services/prisma";
import {
  completeReadingProgress,
  parseManualProgress,
  statusChangeForProgress,
  type ManualProgressEntry,
} from "@/lib/reading/progress";
import { getApprovedUserId } from "@/lib/auth/session";
import {
  cleanupStorage,
  deleteBookCover,
  deleteBookFile,
  uploadBookCover,
  verifyUploadedBookFile,
} from "@/lib/books/upload";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { MAX_PAGE_COUNT, parseRating } from "@/lib/books/labels";
import { parseReadUrl } from "@/lib/books/readUrl";
import { deleteBookActivitySocial } from "@/lib/reading/activitySocial";
import {
  chapterProgress,
  parseChapter,
  parseReleaseStatus,
  parseWeekday,
  tracksChapters,
} from "@/lib/chapters/rules";
import { linkBookToWork } from "@/lib/works/link";

/* Livro do usuário atual; de outra pessoa (ou inexistente) é erro. */
async function findOwnBook(id: number, userId: string) {
  const book = Number.isInteger(id)
    ? await prisma.book.findFirst({ where: { id, userId } })
    : null;

  if (!book) {
    throw new Error("Livro não encontrado.");
  }

  return book;
}

export async function updateBook(formData: FormData) {
  const userId = await getApprovedUserId();
  const id = Number(formData.get("id"));

  const title = formData.get("title") as string;
  const creator = joinCreators(parseCreators(formData.get("creator") as string | null));

  const typeRaw = formData.get("type");
  const statusRaw = formData.get("status");

  const ratingRaw = formData.get("rating") as string;
  const notes = formData.get("notes") as string;

  const filePathRaw = formData.get("filePath");
  const cover = formData.get("cover");

  const status = Object.values(ReadingStatus).includes(
    statusRaw as ReadingStatus,
  )
    ? (statusRaw as ReadingStatus)
    : ReadingStatus.WANT_TO_READ;

  const type = Object.values(ContentType).includes(typeRaw as ContentType)
    ? (typeRaw as ContentType)
    : null;

  const current = await findOwnBook(id, userId);

  const data: Parameters<typeof prisma.book.update>[0]["data"] = {
    title,
    creator,

    status,

    /* Livro de série segue o tipo dela (o campo fica travado na página). */
    type: current.seriesId ? current.type : (type ?? current.type),

    /*
     * Por padrão mantém o formato atual.
     */
    format: current.format,

    notes: notes || null,

    rating: parseRating(ratingRaw),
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

  /*
   * ==========================================
   * NOVA CAPA
   * ==========================================
   */

  if (cover instanceof File && cover.size > 0) {
    const uploadedCover = await uploadBookCover(cover);

    data.coverUrl = uploadedCover.url;
    data.coverPublicId = uploadedCover.publicId;
  }

  /*
   * ==========================================
   * NOVO ARQUIVO
   * ==========================================
   */

  /*
   * O novo arquivo já foi enviado pelo navegador direto ao storage
   * (caminho novo e único). O formato muda de acordo com o arquivo.
   */
  if (typeof filePathRaw === "string" && filePathRaw) {
    try {
      /* O arquivo antigo será apagado: não conta no espaço usado. */
      const uploadedFile = await verifyUploadedBookFile(filePathRaw, userId, id);

      data.filePath = uploadedFile.filePath;
      data.format = uploadedFile.format;
      data.fileSize = uploadedFile.fileSize;
    } catch (error) {
      const newCoverPublicId = data.coverPublicId;

      if (typeof newCoverPublicId === "string") {
        await cleanupStorage([deleteBookCover(newCoverPublicId)]);
      }

      throw error;
    }
  }

  /*
   * ==========================================
   * DATAS DE LEITURA
   * ==========================================
   */

  if (
    status === ReadingStatus.READING &&
    current.status !== ReadingStatus.READING &&
    !current.startedAt
  ) {
    data.startedAt = new Date();
  }

  if (status === ReadingStatus.READ && current.status !== ReadingStatus.READ) {
    data.finishedAt = new Date();
  }

  try {
    await prisma.book.update({
      where: {
        id,
      },
      data,
    });
  } catch (error) {
    /*
     * O banco não foi atualizado: remove a capa e o arquivo novos.
     */
    const newCoverPublicId = data.coverPublicId;
    const newFilePath = data.filePath;

    await cleanupStorage([
      ...(typeof newCoverPublicId === "string"
        ? [deleteBookCover(newCoverPublicId)]
        : []),
      ...(typeof newFilePath === "string" ? [deleteBookFile(newFilePath)] : []),
    ]);

    throw error;
  }

  /*
   * Só depois de o banco apontar para os novos arquivos,
   * remove os antigos que foram substituídos.
   */
  const replacedFiles: Array<Promise<unknown>> = [];

  if (data.coverPublicId && current.coverPublicId) {
    replacedFiles.push(deleteBookCover(current.coverPublicId));
  }

  if (
    typeof data.filePath === "string" &&
    current.filePath &&
    current.filePath !== data.filePath
  ) {
    replacedFiles.push(deleteBookFile(current.filePath));
  }

  await cleanupStorage(replacedFiles);

  if (status === ReadingStatus.READ && current.status !== ReadingStatus.READ) {
    await completeReadingProgress(id, current.pageCount);
  }

  /* Título, autor ou tipo novos podem ser outra obra no Explorar. */
  await linkBookToWork(id, {
    rematch: title !== current.title || creator !== current.creator || data.type !== current.type,
  });

  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${id}`);
}

async function removeBook(formData: FormData) {
  const userId = await getApprovedUserId();
  const id = Number(formData.get("id"));

  const book = await findOwnBook(id, userId);

  await prisma.book.delete({ where: { id: book.id } });
  await deleteBookActivitySocial(book.id);

  /*
   * O registro já foi removido; falhas ao limpar o storage
   * não devem impedir a exclusão.
   */
  await cleanupStorage([
    ...(book.coverPublicId ? [deleteBookCover(book.coverPublicId)] : []),
    ...(book.filePath ? [deleteBookFile(book.filePath)] : []),
  ]);

  revalidatePath("/");
  revalidatePath("/library");
}

/*
 * Remove só o arquivo do livro (libera o espaço no R2). O livro fica na
 * estante com status, nota, notas e progresso; passa a ser registrado à
 * mão (aba Leitura). Os marcadores saem junto: apontam para posições
 * daquele arquivo.
 */
export async function removeBookFile(id: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (!book.filePath) {
    return;
  }

  await prisma.$transaction([
    prisma.book.update({
      where: { id: book.id },
      data: { filePath: null, format: null, fileSize: null },
    }),
    prisma.bookmark.deleteMany({ where: { bookId: book.id } }),
  ]);

  /* O banco já não aponta para o arquivo; falha ao apagar só vai pro log. */
  await cleanupStorage([deleteBookFile(book.filePath)]);

  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${book.id}`);
}

/*
 * Exclui o livro e permanece na página atual (ex.: menu do card).
 */
export async function deleteBook(formData: FormData) {
  await removeBook(formData);
}

/*
 * Exclui o livro e volta para a biblioteca (ex.: página de detalhe).
 */
export async function deleteBookAndRedirect(formData: FormData) {
  await removeBook(formData);

  redirect("/library");
}

/*
 * Registro manual de leitura (livro lido fora do site, ex.: físico ou
 * Kindle). Grava o valor informado mesmo que seja menor que o salvo
 * (a pessoa pode corrigir) e ajusta o status como o leitor do site
 * (ver `statusChangeForProgress`).
 */
export async function logReadingProgress(id: number, entry: ManualProgressEntry) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  const progress = parseManualProgress(entry, book.pageCount, MAX_PAGE_COUNT);

  if (!progress) {
    throw new Error("Progresso inválido.");
  }

  const { pageCount, ...readingProgress } = progress;

  const data: Parameters<typeof prisma.book.update>[0]["data"] = {
    pageCount,
    ...statusChangeForProgress(book, progress.percentage),
  };

  await prisma.$transaction([
    prisma.book.update({ where: { id: book.id }, data }),
    prisma.readingProgress.upsert({
      where: { bookId: book.id },
      create: { bookId: book.id, ...readingProgress },
      update: readingProgress,
    }),
  ]);

  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${book.id}`);
}

function revalidateBook(id: number) {
  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${id}`);
}

/*
 * Modo capítulo: "parei no capítulo N". Grava no progresso como
 * `manual-chapter:N` e ajusta o status como o registro por página (só uma
 * obra completa lida até o último capítulo vira "Lido").
 */
export async function logChapterProgress(id: number, chapterRaw: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);
  const chapter = parseChapter(chapterRaw);

  if (!tracksChapters(book) || chapter === null) {
    throw new Error("Capítulo inválido.");
  }

  const progress = chapterProgress(chapter, book);

  await prisma.$transaction([
    prisma.book.update({
      where: { id: book.id },
      /* Sem o último lançado anotado a % fica 0: ter lido algum capítulo já é "Lendo". */
      data: statusChangeForProgress(book, chapter > 0 ? Math.max(progress.percentage, 0.1) : 0) ?? {},
    }),
    prisma.readingProgress.upsert({
      where: { bookId: book.id },
      create: { bookId: book.id, ...progress },
      update: progress,
    }),
  ]);

  revalidateBook(book.id);
}

/*
 * Quadro "Publicação" do modo capítulo: situação, dia de lançamento e
 * último capítulo lançado. Anotar o último guarda a data, base da
 * estimativa dos novos (ver `estimateLatestChapter`).
 */
export async function updateChapterRelease(
  id: number,
  release: { releaseStatus: unknown; releaseWeekday: unknown; latestChapter: unknown },
) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (!tracksChapters(book)) {
    throw new Error("Este livro não está no modo capítulo.");
  }

  const latestChapter = parseChapter(release.latestChapter);

  if (release.latestChapter !== "" && release.latestChapter !== null && latestChapter === null) {
    throw new Error("Capítulo inválido.");
  }

  await prisma.book.update({
    where: { id: book.id },
    data: {
      releaseStatus: parseReleaseStatus(release.releaseStatus),
      releaseWeekday: parseWeekday(release.releaseWeekday),
      latestChapter,
      latestChapterAt:
        latestChapter === null
          ? null
          : latestChapter === book.latestChapter && book.latestChapterAt
            ? book.latestChapterAt
            : new Date(),
    },
  });

  revalidateBook(book.id);
}

/*
 * Marca o livro como "Abandonado" (atalho do widget "Parados"). O
 * progresso fica salvo: se a pessoa voltar a ler, o leitor o põe de novo
 * em "Lendo" (ver `statusChangeForProgress`).
 */
export async function setBookPrivacy(id: number, isPrivate: boolean) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  await prisma.book.update({
    where: { id: book.id },
    data: { isPrivate: isPrivate === true },
  });

  revalidatePath("/");
  revalidatePath("/pessoas");
  revalidatePath(`/library/${book.id}`);
  revalidatePath("/u/[username]", "page");
}

export async function abandonBook(id: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (book.status === ReadingStatus.ABANDONED) return;

  await prisma.book.update({
    where: { id: book.id },
    data: { status: ReadingStatus.ABANDONED },
  });

  revalidatePath("/");
  revalidatePath("/library");
  revalidatePath(`/library/${book.id}`);
}
