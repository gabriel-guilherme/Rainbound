
import { spineBookInclude, toSpineBook } from "../../books/spine";
import { prisma } from "@rainbound/db";
import { parseIds, parseShelfInput } from "../rules";
import { getUserShelves } from "./shelves";

/*
 * Prateleiras criadas pela pessoa. Erros voltam como `{ error }` (os
 * lançados somem em produção). Toda consulta filtra pelo dono.
 */

type ShelfPayload = {
  name: string;
  description?: string;
  color: string;
  bookIds: number[];
};

async function ownBookIds(userId: string, raw: unknown) {
  const ids = parseIds(raw);

  if (ids.length === 0) return [];

  const books = await prisma.book.findMany({
    where: { id: { in: ids }, userId },
    select: { id: true },
  });
  const owned = new Set(books.map((book) => book.id));

  return ids.filter((id) => owned.has(id));
}

export async function createShelf(userId: string, payload: ShelfPayload) {
  const parsed = parseShelfInput(payload);

  if ("error" in parsed) return { error: parsed.error };

  const bookIds = await ownBookIds(userId, payload.bookIds);

  const last = await prisma.shelf.findFirst({
    where: { userId },
    orderBy: { position: "desc" },
    select: { position: true },
  });

  const shelf = await prisma.shelf.create({
    data: {
      userId,
      ...parsed.value,
      position: (last?.position ?? -1) + 1,
      books: { create: bookIds.map((bookId) => ({ bookId })) },
    },
    select: { id: true },
  });

  return { id: shelf.id };
}

export async function updateShelf(userId: string, id: number, payload: ShelfPayload) {
  const parsed = parseShelfInput(payload);

  if ("error" in parsed) return { error: parsed.error };

  const shelf = await prisma.shelf.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!shelf) return { error: "Prateleira não encontrada." };

  const bookIds = await ownBookIds(userId, payload.bookIds);

  await prisma.$transaction([
    prisma.shelf.update({ where: { id }, data: parsed.value }),
    prisma.shelfBook.deleteMany({
      where: { shelfId: id, bookId: { notIn: bookIds } },
    }),
    prisma.shelfBook.createMany({
      data: bookIds.map((bookId) => ({ shelfId: id, bookId })),
      skipDuplicates: true,
    }),
  ]);

  return { id };
}

export async function deleteShelf(userId: string, id: number) {
  if (Number.isSafeInteger(id)) {
    await prisma.shelf.deleteMany({ where: { id, userId } });
  }
}

export async function setBookShelves(userId: string, bookId: number, shelfIds: number[]) {
  const book = Number.isSafeInteger(bookId)
    ? await prisma.book.findFirst({ where: { id: bookId, userId }, select: { id: true } })
    : null;

  if (!book) return { error: "Livro não encontrado." };

  const wanted = parseIds(shelfIds);
  const shelves = await prisma.shelf.findMany({
    where: { userId },
    select: { id: true },
  });
  const ownIds = shelves.map((shelf) => shelf.id);
  const keep = wanted.filter((id) => ownIds.includes(id));

  await prisma.$transaction([
    prisma.shelfBook.deleteMany({
      where: { bookId, shelfId: { in: ownIds, notIn: keep } },
    }),
    prisma.shelfBook.createMany({
      data: keep.map((shelfId) => ({ shelfId, bookId })),
      skipDuplicates: true,
    }),
  ]);

  return { ok: true as const };
}

export async function listShelfPickerBooks(userId: string) {
  const books = await prisma.book.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: spineBookInclude,
  });

  return books.map(toSpineBook);
}

export async function listMyShelves(userId: string) {
  const shelves = await getUserShelves(userId);

  return shelves.map(({ id, name, description, color }) => ({ id, name, description, color }));
}
