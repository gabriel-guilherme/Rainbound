"use server";

import type { OfflineBookPackage } from "@/lib/offline/books";
import type { createBookmark as create } from "@rainbound/core/reading/server/readerCommands";

import { apiAction, apiRequest } from "@/lib/api/server";

/*
 * Actions do leitor: repassam à API (/v1/books/{id}/...); a regra fica no
 * core (reading/readerCommands.ts).
 */

type ProgressData = {
  currentPosition: number;
  totalPositions: number;
  percentage: number;
  locator?: string | null;
};

type BookmarkItem = Awaited<ReturnType<typeof create>>;

/*
 * Salvamento automático do leitor: só avança. Não recarrega as páginas a
 * cada página virada; a estante busca o status de novo ao abrir.
 */
export async function saveBookProgress(bookId: number, data: ProgressData) {
  const result = await apiRequest<{ saved: boolean }>(`/v1/books/${bookId}/reading-progress`, {
    method: "POST",
    json: data,
  });

  return result.saved;
}

/* "Salvar aqui" no marcador padrão: grava a posição atual mesmo que seja anterior à salva. */
export async function setBookProgress(bookId: number, data: ProgressData) {
  await apiAction(`/v1/books/${bookId}/reading-progress`, { method: "PUT", json: data });
}

export async function createBookmark(bookId: number, name: string, data: ProgressData) {
  return apiRequest<BookmarkItem>(`/v1/books/${bookId}/bookmarks`, { method: "POST", json: { name, position: data } });
}

export async function renameBookmark(bookId: number, bookmarkId: number, name: string) {
  return apiRequest<BookmarkItem>(`/v1/books/${bookId}/bookmarks/${bookmarkId}`, {
    method: "PATCH",
    json: { name },
  });
}

export async function deleteBookmark(bookId: number, bookmarkId: number) {
  await apiRequest(`/v1/books/${bookId}/bookmarks/${bookmarkId}`, { method: "DELETE" });
}

/*
 * Tudo o que o leitor offline precisa de um livro (botão "Baixar para ler
 * offline"). O navegador baixa o arquivo e guarda no aparelho (lib/offline/books.ts).
 */
export async function getOfflineBookPackage(bookId: number): Promise<OfflineBookPackage> {
  return apiRequest<OfflineBookPackage>(`/v1/books/${bookId}/offline-package`);
}
