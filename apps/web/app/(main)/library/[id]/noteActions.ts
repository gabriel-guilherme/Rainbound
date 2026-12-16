"use server";

import type { BookNoteItem } from "@rainbound/core/books/notes";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Notas da página do livro (aba Notas): repassam à API; a regra fica no
 * core (books/noteCommands.ts). Devolvem `{ error }` em vez de lançar: em
 * produção a mensagem de um erro lançado não chega ao navegador.
 */

type NoteInput = { text: unknown; location: unknown };
type NoteResult = { note: BookNoteItem; error?: undefined } | { error: string; note?: undefined };

function noteBody(input: NoteInput) {
  return { text: input.text, location: input.location ?? null };
}

export async function addBookNote(bookId: number, input: NoteInput): Promise<NoteResult> {
  return apiActionResult<NoteResult>(`/v1/books/${bookId}/notes`, { json: noteBody(input) });
}

export async function updateBookNote(noteId: number, input: NoteInput): Promise<NoteResult> {
  return apiActionResult<NoteResult>(`/v1/notes/${noteId}`, { method: "PATCH", json: noteBody(input) });
}

export async function deleteBookNote(noteId: number): Promise<{ error?: string }> {
  const result = await apiActionResult(`/v1/notes/${noteId}`, { method: "DELETE" });

  return "error" in (result as object) ? (result as { error: string }) : {};
}

/* Põe a anotação no destaque do perfil ou tira (até MAX_FEATURED_NOTES). */
export async function setNoteFeatured(noteId: number, featured: boolean): Promise<{ error?: string }> {
  const result = await apiActionResult(`/v1/notes/${noteId}/featured`, { method: "PUT", json: { featured } });

  return "error" in (result as object) ? (result as { error: string }) : {};
}

/* Anda uma casa na vitrine do destaque (-1: para a frente, 1: para trás). */
export async function moveFeaturedNote(noteId: number, step: number) {
  if (step !== -1 && step !== 1) return;

  await apiAction(`/v1/notes/${noteId}/move`, { json: { step } });
}
