
import { FEATURED_NOTES_LIMIT_MESSAGE, FEATURED_NOTES_ORDER, MAX_FEATURED_NOTES } from "../featuredNotes";
import { parseNoteInput, type BookNoteItem } from "../notes";
import { findOwnBook } from "./own";
import { prisma } from "@rainbound/db";

/*
 * Notas da página do livro (aba Notas): adicionar, editar, apagar e
 * destacar no perfil. Só o dono mexe. Erro de regra volta como `{ error }`.
 */

const noteSelect = {
  id: true,
  text: true,
  location: true,
  featuredPosition: true,
  createdAt: true,
  updatedAt: true,
} as const;

type NoteInput = { text: unknown; location: unknown };
type NoteResult = { note: BookNoteItem; error?: undefined } | { error: string; note?: undefined };

async function findOwnNote(noteId: unknown, userId: string) {
  if (typeof noteId !== "number" || !Number.isInteger(noteId)) return null;

  return prisma.bookNote.findFirst({
    where: { id: noteId, book: { userId } },
    select: { id: true, bookId: true, featuredPosition: true },
  });
}

export async function addBookNote(userId: string, bookId: number, input: NoteInput): Promise<NoteResult> {
  const book = await findOwnBook(bookId, userId);
  const parsed = parseNoteInput(input);

  if ("error" in parsed) return { error: parsed.error };

  const note = await prisma.bookNote.create({
    data: { bookId: book.id, text: parsed.text, location: parsed.location },
    select: noteSelect,
  });

  return { note };
}

export async function updateBookNote(userId: string, noteId: number, input: NoteInput): Promise<NoteResult> {
  const current = await findOwnNote(noteId, userId);

  if (!current) return { error: "Nota não encontrada." };

  const parsed = parseNoteInput(input);

  if ("error" in parsed) return { error: parsed.error };

  const note = await prisma.bookNote.update({
    where: { id: current.id },
    data: { text: parsed.text, location: parsed.location },
    select: noteSelect,
  });

  return { note };
}

export async function deleteBookNote(userId: string, noteId: number) {
  const current = await findOwnNote(noteId, userId);

  if (!current) return { error: "Nota não encontrada." };

  await prisma.bookNote.delete({ where: { id: current.id } });

  return {};
}

/*
 * Põe a anotação no destaque do perfil (no fim da vitrine) ou tira. Até
 * MAX_FEATURED_NOTES; passou disso, devolve o aviso.
 */
export async function setNoteFeatured(userId: string, noteId: number, featured: boolean): Promise<{ error?: string }> {
  const note = await findOwnNote(noteId, userId);

  if (!note) return { error: "Nota não encontrada." };

  if (!featured) {
    if (note.featuredPosition !== null) {
      await prisma.bookNote.update({ where: { id: note.id }, data: { featuredPosition: null } });
    }

    return {};
  }

  if (note.featuredPosition !== null) return {};

  const mine = { book: { userId }, featuredPosition: { not: null } };
  const [count, last] = await Promise.all([
    prisma.bookNote.count({ where: mine }),
    prisma.bookNote.aggregate({ where: mine, _max: { featuredPosition: true } }),
  ]);

  if (count >= MAX_FEATURED_NOTES) return { error: FEATURED_NOTES_LIMIT_MESSAGE };

  await prisma.bookNote.update({
    where: { id: note.id },
    data: { featuredPosition: (last._max.featuredPosition ?? -1) + 1 },
  });

  return {};
}

/*
 * Anda uma casa na vitrine do destaque (-1: para a frente, 1: para trás) e
 * renumera tudo de 0 em diante.
 */
export async function moveFeaturedNote(userId: string, noteId: number, step: number) {
  const note = await findOwnNote(noteId, userId);

  if (!note || note.featuredPosition === null || (step !== -1 && step !== 1)) return;

  const ids = (
    await prisma.bookNote.findMany({
      where: { book: { userId }, featuredPosition: { not: null } },
      orderBy: FEATURED_NOTES_ORDER,
      select: { id: true },
    })
  ).map((item) => item.id);

  const from = ids.indexOf(note.id);
  const to = from + step;

  if (from < 0 || to < 0 || to >= ids.length) return;

  [ids[from], ids[to]] = [ids[to], ids[from]];

  await prisma.$transaction(
    ids.map((id, position) => prisma.bookNote.update({ where: { id }, data: { featuredPosition: position } })),
  );
}
