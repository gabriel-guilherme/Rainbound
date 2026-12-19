import { prisma } from "@rainbound/db";
import { ReadingStatus } from "@rainbound/db/enums";

import { parseIds } from "../../shelves/rules";
import { refreshBookWorks } from "../../works/server/link";
import { deleteOwnBook } from "./bookCommands";

/*
 * Ações em massa da estante (seleção de livros e prateleiras): apagar,
 * mudar o status, privado/público, colocar ou tirar de uma prateleira e
 * apagar prateleiras. Tudo filtra pelo dono; ids de outra pessoa ou que
 * não existem são ignorados. Erro de regra volta como `{ error }`.
 */

/* Itens por pedido (uma página da estante tem 48; "marcar todos" de várias páginas cabe). */
export const MAX_BULK_ITEMS = 500;

function bulkIds(raw: unknown) {
  return parseIds(raw).slice(0, MAX_BULK_ITEMS);
}

async function ownBooks(userId: string, raw: unknown) {
  const ids = bulkIds(raw);

  if (ids.length === 0) return [];

  return prisma.book.findMany({
    where: { id: { in: ids }, userId },
    select: { id: true, workId: true, seriesId: true },
  });
}

/*
 * Recalcula no Explorar as obras e séries dos livros (uma vez cada), como
 * as ações de um livro só fazem depois de mudar o que conta lá.
 */
async function refreshWorksOf(books: { workId: number | null; seriesId: number | null }[]) {
  const seen = new Set<string>();

  for (const book of books) {
    const key = `${book.workId}:${book.seriesId}`;

    if (seen.has(key)) continue;

    seen.add(key);
    await refreshBookWorks(book);
  }
}

/*
 * Apaga os livros um a um pelo mesmo caminho do livro sozinho
 * (deleteOwnBook: atividade, Explorar, arquivo e capa no storage).
 */
export async function deleteOwnBooks(userId: string, raw: unknown) {
  const books = await ownBooks(userId, raw);

  for (const book of books) {
    await deleteOwnBook(userId, book.id);
  }

  return { count: books.length };
}

/*
 * Mesmo status para todos, com as datas da página do livro: "Lendo" marca
 * o começo de quem ainda não tinha; "Lido", o fim de quem não estava lido.
 */
export async function setBooksStatus(userId: string, raw: unknown, status: ReadingStatus) {
  if (!Object.values(ReadingStatus).includes(status)) return { error: "Status inválido." };

  const ids = (await ownBooks(userId, raw)).map((book) => book.id);

  if (ids.length === 0) return { count: 0 };

  const now = new Date();
  const where = { id: { in: ids }, userId };

  await prisma.$transaction([
    ...(status === ReadingStatus.READING
      ? [prisma.book.updateMany({ where: { ...where, startedAt: null }, data: { startedAt: now } })]
      : []),
    ...(status === ReadingStatus.READ
      ? [
          prisma.book.updateMany({
            where: { ...where, status: { not: ReadingStatus.READ } },
            data: { finishedAt: now },
          }),
        ]
      : []),
    prisma.book.updateMany({ where, data: { status } }),
  ]);

  return { count: ids.length };
}

/* Privado ou público para todos (books/privacy.ts), recalculando o Explorar. */
export async function setBooksPrivacy(userId: string, raw: unknown, isPrivate: boolean) {
  const books = await ownBooks(userId, raw);

  if (books.length === 0) return { count: 0 };

  await prisma.book.updateMany({
    where: { id: { in: books.map((book) => book.id) }, userId },
    data: { isPrivate: isPrivate === true },
  });
  await refreshWorksOf(books);

  return { count: books.length };
}

/* Coloca os livros numa prateleira da pessoa ("add") ou tira dela ("remove"). */
export async function setBooksShelf(
  userId: string,
  raw: unknown,
  shelfId: number,
  action: "add" | "remove",
) {
  const shelf = Number.isSafeInteger(shelfId)
    ? await prisma.shelf.findFirst({ where: { id: shelfId, userId }, select: { id: true } })
    : null;

  if (!shelf) return { error: "Prateleira não encontrada." };

  const ids = (await ownBooks(userId, raw)).map((book) => book.id);

  if (action === "add") {
    await prisma.shelfBook.createMany({
      data: ids.map((bookId) => ({ shelfId: shelf.id, bookId })),
      skipDuplicates: true,
    });
  } else {
    await prisma.shelfBook.deleteMany({ where: { shelfId: shelf.id, bookId: { in: ids } } });
  }

  return { count: ids.length };
}

/* Apaga prateleiras da pessoa; os livros ficam na estante. */
export async function deleteOwnShelves(userId: string, raw: unknown) {
  const ids = bulkIds(raw);

  if (ids.length === 0) return { count: 0 };

  const { count } = await prisma.shelf.deleteMany({ where: { id: { in: ids }, userId } });

  return { count };
}
