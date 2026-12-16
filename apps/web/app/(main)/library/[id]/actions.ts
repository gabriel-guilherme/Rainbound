"use server";

import { redirect } from "next/navigation";

import { apiAction, apiActionResult } from "@/lib/api/server";

/*
 * Actions da página do livro: repassam à API (apps/api, /v1/books/{id}); a
 * regra fica no core (books/bookCommands.ts). O registro de leitura e de
 * capítulos fica em progressActions.ts; as notas, em noteActions.ts.
 */

/* Salvamento automático da página do livro. */
export async function updateBook(formData: FormData) {
  await apiAction(`/v1/books/${Number(formData.get("id"))}`, { method: "PATCH", form: formData });
}

async function removeBook(formData: FormData) {
  await apiAction(`/v1/books/${Number(formData.get("id"))}`, { method: "DELETE" });
}

/* Remove só o arquivo do livro (libera o espaço no R2); os marcadores saem junto. */
export async function removeBookFile(id: number) {
  await apiAction(`/v1/books/${id}/file`, { method: "DELETE" });
}

export async function removeBookCover(id: number) {
  await apiAction(`/v1/books/${id}/cover`, { method: "DELETE" });
}

/* Exclui o livro e permanece na página atual (ex.: menu do card). */
export async function deleteBook(formData: FormData) {
  await removeBook(formData);
}

/* Exclui o livro e volta para a biblioteca (ex.: página de detalhe). */
export async function deleteBookAndRedirect(formData: FormData) {
  await removeBook(formData);

  redirect("/library");
}

export async function setBookPrivacy(id: number, isPrivate: boolean) {
  await apiAction(`/v1/books/${id}/privacy`, { method: "PUT", json: { isPrivate: isPrivate === true } });
}

/* Cor da lombada (id de SPINE_COLORS; null volta à automática). */
export async function setBookSpineColor(id: number, color: string | null): Promise<{ error?: string }> {
  const result = await apiActionResult(`/v1/books/${id}/spine-color`, { method: "PUT", json: { color } });

  return "error" in (result as object) ? (result as { error: string }) : {};
}

/* Marca o livro como "Abandonado" (atalho do widget "Parados"). */
export async function abandonBook(id: number) {
  await apiAction(`/v1/books/${id}/abandon`);
}
