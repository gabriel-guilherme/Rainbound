"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ReadingStatus } from "@/generated/prisma/enums";
import { getApprovedUserId } from "@/lib/auth/session";
import { findOwnBook, revalidateBook } from "@/lib/books/own";
import { findSpineColor } from "@/lib/books/spineColors";
import { attachBookUploads, buildBookUpdate, saveBookUpdate } from "@/lib/books/update";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "@/lib/books/upload";
import { deleteBookActivitySocial } from "@/lib/reading/activitySocial";
import { completeReadingProgress } from "@/lib/reading/progress";
import { prisma } from "@/lib/services/prisma";
import { linkBookToWork, refreshBookWorks } from "@/lib/works/link";

/*
 * Actions da página do livro: salvar (automático), apagar, tirar o
 * arquivo ou a capa, privacidade e "Abandonado". O registro de leitura e de
 * capítulos fica em progressActions.ts.
 */

/* Salvamento automático da página do livro (as etapas ficam em lib/books/update.ts). */
export async function updateBook(formData: FormData) {
  const userId = await getApprovedUserId();
  const current = await findOwnBook(Number(formData.get("id")), userId);
  const data = buildBookUpdate(formData, current);

  await attachBookUploads(data, formData, userId, current.id);
  await saveBookUpdate(current, data);

  if (data.status === ReadingStatus.READ && current.status !== ReadingStatus.READ) {
    await completeReadingProgress(current.id, current.pageCount);
  }

  /* Título, autor ou tipo novos podem ser outra obra no Explorar. */
  await linkBookToWork(current.id, {
    rematch: data.title !== current.title || data.creator !== current.creator || data.type !== current.type,
  });

  revalidateBook(current.id);
}

async function removeBook(formData: FormData) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(Number(formData.get("id")), userId);

  await prisma.book.delete({ where: { id: book.id } });
  await deleteBookActivitySocial(book.id);
  await refreshBookWorks(book);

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

  revalidateBook(book.id);
}

/*
 * Tira a capa do livro (volta à capa padrão). A obra e a série do Explorar
 * recalculam a capa sem ela; a enviada sai do Cloudinary.
 */
export async function removeBookCover(id: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (!book.coverUrl) {
    return;
  }

  await prisma.book.update({
    where: { id: book.id },
    data: { coverUrl: null, coverPublicId: null },
  });

  await refreshBookWorks(book);


  if (book.coverPublicId) await cleanupStorage([deleteBookCover(book.coverPublicId)]);

  revalidateBook(book.id);
  revalidatePath("/u/[username]", "page");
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
 * Liga ou desliga o livro privado (só o dono vê; lib/books/privacy.ts) e
 * recalcula a obra e a série dele no Explorar, onde só contam os públicos.
 */
export async function setBookPrivacy(id: number, isPrivate: boolean) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  await prisma.book.update({
    where: { id: book.id },
    data: { isPrivate: isPrivate === true },
  });
  await refreshBookWorks(book);

  revalidatePath("/");
  revalidatePath("/pessoas");
  revalidatePath(`/library/${book.id}`);
  revalidatePath("/u/[username]", "page");
}

/*
 * Cor da lombada do livro (id de SPINE_COLORS; null volta à automática).
 * Volume de série usa a da série enquanto estiver nela.
 */
export async function setBookSpineColor(id: number, color: string | null) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);
  const spineColor = color === null ? null : findSpineColor(color)?.id;

  if (spineColor === undefined) return { error: "Cor inválida." };

  await prisma.book.update({
    where: { id: book.id },
    data: { spineColor },
  });

  revalidateBook(book.id);
  revalidatePath("/u/[username]", "page");

  return {};
}

/*
 * Marca o livro como "Abandonado" (atalho do widget "Parados"). O
 * progresso fica salvo: se a pessoa voltar a ler, o leitor o põe de novo
 * em "Lendo" (ver `statusChangeForProgress`).
 */
export async function abandonBook(id: number) {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(id, userId);

  if (book.status === ReadingStatus.ABANDONED) return;

  await prisma.book.update({
    where: { id: book.id },
    data: { status: ReadingStatus.ABANDONED },
  });

  revalidateBook(book.id);
}
