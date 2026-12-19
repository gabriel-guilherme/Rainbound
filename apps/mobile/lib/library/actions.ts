import type { ReadingStatus } from "@rainbound/db/enums";
import type { LibraryPreferences } from "@rainbound/core/preferences/library";

import { apiFetch } from "../api";

/*
 * Ações da estante pela API, as mesmas do site: em massa (/v1/library/bulk/...,
 * que também servem para um livro só) e as escolhas salvas na conta.
 */

type BulkResult = { count: number };

export function setBooksStatus(bookIds: number[], status: ReadingStatus) {
  return apiFetch<BulkResult>("/v1/library/bulk/status", { method: "POST", json: { bookIds, status } });
}

export function setBooksPrivacy(bookIds: number[], isPrivate: boolean) {
  return apiFetch<BulkResult>("/v1/library/bulk/privacy", { method: "POST", json: { bookIds, isPrivate } });
}

export function setBooksShelf(bookIds: number[], shelfId: number, action: "add" | "remove") {
  return apiFetch<BulkResult>("/v1/library/bulk/shelf", { method: "POST", json: { bookIds, shelfId, action } });
}

export function deleteBooks(bookIds: number[]) {
  return apiFetch<BulkResult>("/v1/library/bulk/delete", { method: "POST", json: { bookIds } });
}

export function deleteShelves(shelfIds: number[]) {
  return apiFetch<BulkResult>("/v1/library/bulk/delete-shelves", { method: "POST", json: { shelfIds } });
}

/* Guarda na conta a visualização, a ordem, o status, "Sem séries" ou "Agrupar" (vale no site também). */
export function saveLibraryPreferences(patch: Partial<LibraryPreferences>) {
  return apiFetch("/v1/me/preferences/library", { method: "PUT", json: { value: patch } });
}
