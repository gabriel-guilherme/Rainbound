"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getApprovedUserId } from "@/lib/auth/session";
import { spineBookInclude, toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";
import { parseIds, parseShelfInput } from "@/lib/shelves/rules";
import { getUserShelves } from "@/lib/shelves/server";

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

function revalidateShelves() {
  revalidatePath("/library", "layout");
}

export async function createShelf(payload: ShelfPayload) {
  const userId = await getApprovedUserId();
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

  revalidateShelves();

  return { id: shelf.id };
}

export async function updateShelf(id: number, payload: ShelfPayload) {
  const userId = await getApprovedUserId();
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

  revalidateShelves();

  return { id };
}

export async function deleteShelf(formData: FormData) {
  const userId = await getApprovedUserId();
  const id = Number(formData.get("id"));

  if (Number.isSafeInteger(id)) {
    await prisma.shelf.deleteMany({ where: { id, userId } });
  }

  revalidateShelves();
  redirect("/library");
}

export async function setBookShelves(bookId: number, shelfIds: number[]) {
  const userId = await getApprovedUserId();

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

  revalidateShelves();

  return { ok: true as const };
}

export async function listShelfPickerBooks() {
  const userId = await getApprovedUserId();

  const books = await prisma.book.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: spineBookInclude,
  });

  return books.map(toSpineBook);
}

export async function listMyShelves() {
  const userId = await getApprovedUserId();
  const shelves = await getUserShelves(userId);

  return shelves.map(({ id, name, description, color }) => ({ id, name, description, color }));
}
