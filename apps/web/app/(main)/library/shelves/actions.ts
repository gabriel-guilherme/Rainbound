"use server";

import { redirect } from "next/navigation";

import type { listMyShelves as listShelves, listShelfPickerBooks as listPickerBooks } from "@rainbound/core/shelves/server/commands";

import { apiAction, apiActionResult, apiRequest } from "@/lib/api/server";

/*
 * Prateleiras da pessoa: repassam à API (/v1/shelves); a regra fica no core
 * (shelves/commands.ts). Erro de regra volta como `{ error }`.
 */

type ShelfPayload = {
  name: string;
  description?: string;
  color: string;
  bookIds: number[];
};

export async function createShelf(payload: ShelfPayload) {
  return apiActionResult<{ id: number }>("/v1/shelves", { json: payload });
}

export async function updateShelf(id: number, payload: ShelfPayload) {
  return apiActionResult<{ id: number }>(`/v1/shelves/${id}`, { method: "PATCH", json: payload });
}

export async function deleteShelf(formData: FormData) {
  const id = Number(formData.get("id"));

  if (Number.isSafeInteger(id)) await apiAction(`/v1/shelves/${id}`, { method: "DELETE" });

  redirect("/library");
}

export async function setBookShelves(bookId: number, shelfIds: number[]) {
  return apiActionResult<{ ok: true }>(`/v1/books/${bookId}/shelves`, { method: "PUT", json: { shelfIds } });
}

export async function listShelfPickerBooks() {
  return apiRequest<Awaited<ReturnType<typeof listPickerBooks>>>("/v1/shelves/picker-books");
}

export async function listMyShelves() {
  return apiRequest<Awaited<ReturnType<typeof listShelves>>>("/v1/shelves");
}
