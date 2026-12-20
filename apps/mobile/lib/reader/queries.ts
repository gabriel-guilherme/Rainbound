import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ReaderViewSchema, type ReaderView } from "@rainbound/core/pages/contracts";
import type { ReaderPreferences } from "@rainbound/core/preferences/rules";
import { BookmarkSchema } from "@rainbound/core/reading/contracts";
import type { Bookmark, ReaderProgress } from "@rainbound/core/reading/readerData";

import { apiFetch } from "../api";

/* Dados do leitor e o que ele grava, pelas mesmas rotas do site. */

export type { ReaderView };

export const readerKey = (id: number) => ["reader", id] as const;

/*
 * Abre o leitor: livro, progresso, marcadores, preferências e a URL do
 * arquivo (assinada por 1 hora). Não fica guardado: cada abertura pede uma
 * URL nova e o progresso mais recente (pode ter avançado em outro aparelho).
 */
export function useReaderView(id: number) {
  return useQuery({
    queryKey: readerKey(id),
    queryFn: () => apiFetch(`/v1/books/${id}/reader`, { schema: ReaderViewSchema }),
    enabled: Number.isSafeInteger(id) && id > 0,
    gcTime: 0,
    staleTime: 0,
    retry: 1,
  });
}

/* Salvamento automático: o servidor só avança (e ajusta o status). */
export function saveProgress(bookId: number, progress: ReaderProgress) {
  return apiFetch(`/v1/books/${bookId}/reading-progress`, { method: "POST", json: progress, schema: z.object({ saved: z.boolean() }) });
}

/* "Salvar aqui": grava a posição mesmo que seja anterior à salva. */
export function setProgress(bookId: number, progress: ReaderProgress) {
  return apiFetch(`/v1/books/${bookId}/reading-progress`, { method: "PUT", json: progress });
}

export function createBookmark(bookId: number, name: string, position: ReaderProgress): Promise<Bookmark> {
  return apiFetch(`/v1/books/${bookId}/bookmarks`, { method: "POST", json: { name, position }, schema: BookmarkSchema });
}

export function renameBookmark(bookId: number, bookmarkId: number, name: string): Promise<Bookmark> {
  return apiFetch(`/v1/books/${bookId}/bookmarks/${bookmarkId}`, { method: "PATCH", json: { name }, schema: BookmarkSchema });
}

export function deleteBookmark(bookId: number, bookmarkId: number) {
  return apiFetch(`/v1/books/${bookId}/bookmarks/${bookmarkId}`, { method: "DELETE" });
}

/* Preferências do leitor (o conjunto inteiro), as mesmas do site. */
export function saveReaderPreferences(value: ReaderPreferences) {
  return apiFetch("/v1/me/preferences/reader", { method: "PUT", json: { value } });
}
