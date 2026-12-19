import { useQuery, type QueryClient } from "@tanstack/react-query";

import type { ReadingStatus } from "@rainbound/db/enums";
import type { BookQuickViewData } from "@rainbound/core/books/quickView";
import type { getBookPage } from "@rainbound/core/views/bookPage";

import { apiFetch } from "../api";
import { setBooksStatus } from "../library/actions";
import { HOME_KEY } from "../home/queries";
import { invalidateLibrary } from "../library/queries";
import { refreshWidgets } from "../widgets/data";

/* A página do livro, a mesma do site (GET /v1/books/{id}/page). Datas chegam como texto ISO. */
export type BookPageData = Awaited<ReturnType<typeof getBookPage>>;

export const bookKey = (id: number) => ["book", id] as const;

export function useBookPage(id: number) {
  return useQuery({
    queryKey: bookKey(id),
    queryFn: () => apiFetch<BookPageData>(`/v1/books/${id}/page`),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

/*
 * O que a gaveta do livro precisa além do que já veio na lista: as
 * prateleiras (GET /v1/books/{id}/quick-view, a janela rápida do site).
 * Só para os livros da pessoa; nos de outros, a API devolve sem prateleiras.
 */
export function useBookQuickView(id: number | null, enabled: boolean) {
  return useQuery({
    queryKey: ["book", id, "quick-view"],
    queryFn: () => apiFetch<BookQuickViewData>(`/v1/books/${id}/quick-view`),
    enabled: enabled && id !== null,
    staleTime: 60_000,
  });
}

/* Depois de mudar o livro: recarrega a página dele, a estante e o Início (widgets e "Continuar"). */
export async function refreshBook(queryClient: QueryClient, id: number) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: bookKey(id) }),
    invalidateLibrary(queryClient),
    refreshWidgets(queryClient),
    queryClient.invalidateQueries({ queryKey: HOME_KEY }),
  ]);
}

export function setStatus(id: number, status: ReadingStatus) {
  return setBooksStatus([id], status);
}

/* Registro manual de leitura: a página em que parou (com o total) ou a porcentagem. */
export function logProgress(id: number, entry: { mode: "page"; page: number; pageCount: number } | { mode: "percent"; percentage: number }) {
  return apiFetch(`/v1/books/${id}/progress`, { method: "POST", json: entry });
}

export function setPrivacy(id: number, isPrivate: boolean) {
  return apiFetch(`/v1/books/${id}/privacy`, { method: "PUT", json: { isPrivate } });
}

export function addNote(id: number, text: string, location: string | null) {
  return apiFetch(`/v1/books/${id}/notes`, { method: "POST", json: { text, location } });
}

export function deleteNote(noteId: number) {
  return apiFetch(`/v1/notes/${noteId}`, { method: "DELETE" });
}
