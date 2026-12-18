"use server";

import type { ReadingStatus } from "@rainbound/db/enums";

import { apiActionResult } from "@/lib/api/server";

/*
 * Ações em massa da seleção da estante: repassam à API (/v1/library/bulk/...);
 * a regra fica no core (books/bulkCommands.ts). Erro de regra volta como
 * `{ error }`; as páginas recarregam depois.
 */

type BulkResult = { count: number };

export async function deleteBooks(bookIds: number[]) {
  return apiActionResult<BulkResult>("/v1/library/bulk/delete", { json: { bookIds } });
}

export async function setBooksStatus(bookIds: number[], status: ReadingStatus) {
  return apiActionResult<BulkResult>("/v1/library/bulk/status", { json: { bookIds, status } });
}

export async function setBooksPrivacy(bookIds: number[], isPrivate: boolean) {
  return apiActionResult<BulkResult>("/v1/library/bulk/privacy", { json: { bookIds, isPrivate } });
}

export async function setBooksShelf(bookIds: number[], shelfId: number, action: "add" | "remove") {
  return apiActionResult<BulkResult>("/v1/library/bulk/shelf", { json: { bookIds, shelfId, action } });
}

export async function deleteShelves(shelfIds: number[]) {
  return apiActionResult<BulkResult>("/v1/library/bulk/delete-shelves", { json: { shelfIds } });
}
