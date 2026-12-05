"use server";

import { getApprovedUserId } from "@/lib/auth/session";
import { parseNoteInput, type BookNoteItem } from "@/lib/books/notes";
import { findOwnBook, revalidateBook } from "@/lib/books/own";
import { prisma } from "@/lib/services/prisma";

/*
 * Notas da página do livro (aba Notas): adicionar, editar e apagar. Só o
 * dono mexe. Devolvem `{ error }` em vez de lançar: em produção a
 * mensagem de um erro lançado não chega ao navegador.
 */

const noteSelect = { id: true, text: true, location: true, createdAt: true, updatedAt: true } as const;

type NoteInput = { text: unknown; location: unknown };
type NoteResult = { note: BookNoteItem; error?: undefined } | { error: string; note?: undefined };

async function findOwnNote(noteId: unknown, userId: string) {
  if (typeof noteId !== "number" || !Number.isInteger(noteId)) return null;

  return prisma.bookNote.findFirst({
    where: { id: noteId, book: { userId } },
    select: { id: true, bookId: true },
  });
}

export async function addBookNote(bookId: number, input: NoteInput): Promise<NoteResult> {
  const userId = await getApprovedUserId();
  const book = await findOwnBook(bookId, userId);
  const parsed = parseNoteInput(input);

  if ("error" in parsed) return { error: parsed.error };

  const note = await prisma.bookNote.create({
    data: { bookId: book.id, text: parsed.text, location: parsed.location },
    select: noteSelect,
  });

  revalidateBook(book.id);

  return { note };
}

export async function updateBookNote(noteId: number, input: NoteInput): Promise<NoteResult> {
  const userId = await getApprovedUserId();
  const current = await findOwnNote(noteId, userId);

  if (!current) return { error: "Nota não encontrada." };

  const parsed = parseNoteInput(input);

  if ("error" in parsed) return { error: parsed.error };

  const note = await prisma.bookNote.update({
    where: { id: current.id },
    data: { text: parsed.text, location: parsed.location },
    select: noteSelect,
  });

  revalidateBook(current.bookId);

  return { note };
}

export async function deleteBookNote(noteId: number) {
  const userId = await getApprovedUserId();
  const current = await findOwnNote(noteId, userId);

  if (!current) return { error: "Nota não encontrada." };

  await prisma.bookNote.delete({ where: { id: current.id } });

  revalidateBook(current.bookId);

  return {};
}
