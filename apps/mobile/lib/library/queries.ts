import { useInfiniteQuery, useQuery, type QueryClient } from "@tanstack/react-query";

import { StorageUsageSchema } from "@rainbound/core/books/contracts";
import { LibrarySpineListSchema, ListBooksResponseSchema } from "@rainbound/core/library/contracts";
import { LibraryContextSchema } from "@rainbound/core/pages/contracts";
import { toSpineBook } from "@rainbound/core/books/spine";
import type { LibraryPageState } from "@rainbound/core/library/libraryPage";

import { apiFetch } from "../api";
import type { LibraryShelf, SeriesShelfItem } from "./types";

/* Os filtros da lista de livros, como o core monta (resolveLibraryPage). */
export type BookFilters = Partial<LibraryPageState<LibraryShelf>["bookFilters"]>;

/* Tudo que a estante busca fica sob "library": mudou um livro, recarrega tudo. */
export const LIBRARY_KEY = ["library"] as const;

export function invalidateLibrary(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: LIBRARY_KEY });
}

export function useLibraryContext() {
  return useQuery({
    queryKey: [...LIBRARY_KEY, "context"],
    queryFn: () => apiFetch("/v1/library/context", { schema: LibraryContextSchema }),
  });
}

export function useStorage() {
  return useQuery({
    queryKey: [...LIBRARY_KEY, "storage"],
    queryFn: () => apiFetch("/v1/storage", { schema: StorageUsageSchema }),
  });
}

/*
 * Todos os livros com os filtros, só com o que a lombada mostra: a lista é leve
 * e a tela desenha só o que aparece.
 */
export function useSpines(filters: BookFilters, enabled = true) {
  return useQuery({
    queryKey: [...LIBRARY_KEY, "spines", filters],
    queryFn: () => apiFetch("/v1/library/spines", { query: filters, schema: LibrarySpineListSchema }),
    enabled,
  });
}

/* Capas de 48 em 48 (a página da API), carregando a próxima ao chegar no fim. */
export function useCoverPages(filters: BookFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: [...LIBRARY_KEY, "covers", filters],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const result = await apiFetch("/v1/books", {
        query: { ...filters, page: pageParam },
        schema: ListBooksResponseSchema,
      });

      return { ...result, books: result.books.map((book) => ({ ...toSpineBook(book), shelves: book.shelves })) };
    },
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    enabled,
  });
}

export function useSeriesList(enabled = true) {
  return useQuery({
    queryKey: [...LIBRARY_KEY, "series"],
    queryFn: () => apiFetch<SeriesShelfItem[]>("/v1/series"),
    enabled,
  });
}
