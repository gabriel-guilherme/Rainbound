import { prisma } from "@/lib/services/prisma";
import { deleteObject } from "@/lib/services/r2";

/*
 * Envios de arquivo ainda sem livro (PendingUpload). Cada URL de envio
 * entregue ao navegador vira um registro com o tamanho anunciado (que vai
 * assinado na URL: o R2 recusa outro tamanho). Enquanto nenhum livro
 * aponta para o caminho, ele conta no espaço da pessoa; passado o prazo,
 * o arquivo sai do R2. Assim, fechar a aba depois do envio e antes de
 * salvar, ou pedir URLs sem nunca cadastrar, não ocupa espaço para sempre.
 *
 * Apagar o arquivo (deleteBookFile) apaga o registro junto. O que virou
 * livro fica até a limpeza, sem contar duas vezes (o livro já conta).
 */

/*
 * Prazo para o envio virar livro: a URL vale 30 min para começar, e um
 * arquivo de 200 MB numa conexão lenta ainda leva um tempo para chegar.
 */
export const PENDING_UPLOAD_TTL_MS = 3 * 60 * 60 * 1000;

/* Quantos vencidos cada limpeza resolve, para não atrasar o pedido. */
const CLEANUP_BATCH = 50;

export async function registerPendingUpload(userId: string, path: string, size: number) {
  await prisma.pendingUpload.create({ data: { userId, path, size } });
}

/* Caminhos da lista que já são arquivo de algum livro. */
async function savedPaths(paths: string[]) {
  if (paths.length === 0) return new Set<string>();

  const books = await prisma.book.findMany({
    where: { filePath: { in: paths } },
    select: { filePath: true },
  });

  return new Set(books.map((book) => book.filePath));
}

/*
 * Bytes dos envios da pessoa que ainda não viraram livro. `excludePath`:
 * o arquivo sendo conferido agora (conta pelo tamanho real, à parte).
 */
export async function pendingUploadBytes(userId: string, excludePath?: string) {
  const pending = await prisma.pendingUpload.findMany({
    where: { userId, ...(excludePath ? { path: { not: excludePath } } : {}) },
    select: { path: true, size: true },
  });
  const saved = await savedPaths(pending.map((upload) => upload.path));

  return pending.reduce((sum, upload) => (saved.has(upload.path) ? sum : sum + upload.size), 0);
}

/* Caminhos de todos os envios da pessoa (exclusão da conta). */
export async function pendingUploadPaths(userId: string) {
  const pending = await prisma.pendingUpload.findMany({
    where: { userId },
    select: { path: true },
  });

  return pending.map((upload) => upload.path);
}

/*
 * Vencidos (de qualquer pessoa): sem livro, o arquivo sai do R2; com
 * livro, só o registro sai. Falha no R2 fica para a próxima limpeza.
 */
export async function cleanupExpiredUploads() {
  const expired = await prisma.pendingUpload.findMany({
    where: { createdAt: { lt: new Date(Date.now() - PENDING_UPLOAD_TTL_MS) } },
    select: { id: true, path: true },
    orderBy: { createdAt: "asc" },
    take: CLEANUP_BATCH,
  });

  if (expired.length === 0) return;

  const saved = await savedPaths(expired.map((upload) => upload.path));
  const done: number[] = [];

  await Promise.all(
    expired.map(async (upload) => {
      try {
        if (!saved.has(upload.path)) await deleteObject(upload.path);
        done.push(upload.id);
      } catch (error) {
        console.error("Falha ao apagar envio abandonado", upload.path, error);
      }
    }),
  );

  await prisma.pendingUpload.deleteMany({ where: { id: { in: done } } });
}

/* O arquivo saiu do R2: o registro não tem mais o que contar. */
export async function forgetPendingUpload(path: string) {
  await prisma.pendingUpload.deleteMany({ where: { path } });
}
