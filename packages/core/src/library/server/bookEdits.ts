import { ReadingStatus } from "@rainbound/db/enums";
import { findOwnBook } from "../../books/server/own";
import { findSpineColor } from "../../books/spineColors";
import { attachBookUploads, buildBookUpdate, saveBookUpdate } from "../../books/server/update";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "../../books/server/upload";
import { completeReadingProgress } from "../../reading/server/progress";
import { prisma } from "@rainbound/db";
import { linkBookToWork, refreshBookWorks } from "../../works/server/link";

/*
 * Casos de uso da página do livro: salvar (automático), tirar o arquivo ou
 * a capa, privacidade, cor da lombada e "Abandonado". Cadastrar e apagar
 * ficam em commands.ts; o registro de leitura, em progressCommands.ts.
 */

/* Salvamento automático da página do livro (as etapas ficam em update.ts). */
export async function updateBook(userId: string, bookId: number, formData: FormData) {
  const current = await findOwnBook(bookId, userId);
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
}

/*
 * Remove só o arquivo do livro (libera o espaço no R2). O livro fica na
 * estante com status, nota, notas e progresso; passa a ser registrado à
 * mão (aba Leitura). Os marcadores saem junto: apontam para posições
 * daquele arquivo.
 */
export async function removeBookFile(userId: string, id: number) {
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
}

/*
 * Tira a capa do livro (volta à capa padrão). A obra e a série do Explorar
 * recalculam a capa sem ela; a enviada sai do Cloudinary.
 */
export async function removeBookCover(userId: string, id: number) {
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
}

/*
 * Liga ou desliga o livro privado (só o dono vê; books/privacy.ts) e
 * recalcula a obra e a série dele no Explorar, onde só contam os públicos.
 */
export async function setBookPrivacy(userId: string, id: number, isPrivate: boolean) {
  const book = await findOwnBook(id, userId);

  await prisma.book.update({
    where: { id: book.id },
    data: { isPrivate: isPrivate === true },
  });
  await refreshBookWorks(book);
}

/*
 * Cor da lombada do livro (id de SPINE_COLORS; null volta à automática).
 * Volume de série usa a da série enquanto estiver nela.
 */
export async function setBookSpineColor(userId: string, id: number, color: string | null) {
  const book = await findOwnBook(id, userId);
  const spineColor = color === null ? null : findSpineColor(color)?.id;

  if (spineColor === undefined) return { error: "Cor inválida." };

  await prisma.book.update({
    where: { id: book.id },
    data: { spineColor },
  });

  return {};
}

/*
 * Marca o livro como "Abandonado" (atalho do widget "Parados"). O
 * progresso fica salvo: se a pessoa voltar a ler, o leitor o põe de novo
 * em "Lendo" (ver `statusChangeForProgress`).
 */
export async function abandonBook(userId: string, id: number) {
  const book = await findOwnBook(id, userId);

  if (book.status === ReadingStatus.ABANDONED) return;

  await prisma.book.update({
    where: { id: book.id },
    data: { status: ReadingStatus.ABANDONED },
  });
}
