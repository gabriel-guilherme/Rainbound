import { AccountStatus, Role } from "@/generated/prisma/enums";
import { cleanupStorage, deleteBookCover, deleteBookFile } from "@/lib/books/upload";
import { prisma } from "@/lib/services/prisma";

/*
 * Remoções feitas pelo admin a partir de uma denúncia. Cada uma devolve a
 * linha que vai para a anotação da denúncia (o histórico do que foi feito).
 */

const dayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });

/* Acrescenta o que foi feito à anotação da denúncia, com a data. */
export async function logModeration(reportId: number, line: string) {
  const report = await prisma.report.findUnique({ where: { id: reportId }, select: { adminNote: true } });

  if (!report) return;

  const entry = `${dayFormatter.format(new Date())}: ${line}`;

  await prisma.report.update({
    where: { id: reportId },
    data: { adminNote: report.adminNote ? `${report.adminNote}\n${entry}` : entry },
  });
}

/* Tira o arquivo do livro (como o "remover só o arquivo" do dono). */
export async function moderateBookFile(bookId: number) {
  const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true, title: true, filePath: true } });

  if (!book?.filePath) return null;

  await prisma.$transaction([
    prisma.book.update({ where: { id: book.id }, data: { filePath: null, format: null, fileSize: null } }),
    prisma.bookmark.deleteMany({ where: { bookId: book.id } }),
  ]);
  await cleanupStorage([deleteBookFile(book.filePath)]);

  return `arquivo de “${book.title}” removido.`;
}

/*
 * Tira a capa do livro e, onde ela foi repassada (obras e séries do
 * Explorar), tira também. Capa enviada sai do Cloudinary.
 */
export async function moderateBookCover(bookId: number) {
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    select: { id: true, title: true, coverUrl: true, coverPublicId: true },
  });

  if (!book?.coverUrl) return null;

  const coverUrl = book.coverUrl;

  await prisma.$transaction([
    prisma.book.update({ where: { id: book.id }, data: { coverUrl: null, coverPublicId: null } }),
    prisma.work.updateMany({ where: { coverUrl }, data: { coverUrl: null } }),
    prisma.workSeries.updateMany({ where: { coverUrl }, data: { coverUrl: null } }),
  ]);

  if (book.coverPublicId) await cleanupStorage([deleteBookCover(book.coverPublicId)]);

  return `capa de “${book.title}” removida.`;
}

/* Apaga um comentário (e as respostas, em cascata). */
export async function moderateComment(commentId: number) {
  const comment = await prisma.activityComment.findUnique({
    where: { id: commentId },
    select: { id: true, body: true, user: { select: { username: true } } },
  });

  if (!comment) return null;

  await prisma.activityComment.delete({ where: { id: comment.id } });

  const excerpt = comment.body.length > 80 ? `${comment.body.slice(0, 80)}…` : comment.body;

  return `comentário de @${comment.user.username} apagado (“${excerpt}”).`;
}

/* Volta nome de exibição, apresentação e letra do avatar ao padrão. */
export async function moderateProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true, role: true } });

  if (!user?.username || user.role === Role.ADMIN) return null;

  await prisma.user.update({
    where: { id: userId },
    data: { name: user.username, bio: null, avatarLetter: null },
  });

  return `nome, apresentação e avatar de @${user.username} voltaram ao padrão.`;
}

/* Suspende a conta (status recusado) e desconecta todos os aparelhos. */
export async function suspendUser(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { username: true, role: true } });

  if (!user || user.role === Role.ADMIN) return null;

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { status: AccountStatus.REJECTED, reviewedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId } }),
  ]);

  return `conta @${user.username} suspensa.`;
}

/* Comentário citado no endereço da denúncia (".../atividade/x#comentario-12"). */
export function commentIdFromUrl(url: string | null) {
  const match = url?.match(/#comentario-(\d+)/);

  return match ? Number(match[1]) : null;
}
