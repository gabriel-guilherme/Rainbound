"use client";

import { useEffect, useState } from "react";

export type OpenLibraryBook = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  number_of_pages_median?: number;
  subject?: string[];
};

const MIN_QUERY_LENGTH = 2;

export function openLibraryCoverUrl(coverId: number, size: "S" | "M" | "L") {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/*
 * Busca no Open Library enquanto a pessoa digita (com uma pausa curta).
 * Os resultados anteriores ficam na tela até os novos chegarem;
 * `searched` diz se a busca do texto atual já terminou (para o "nada
 * encontrado").
 */
export function useOpenLibrarySearch(query: string, limit = 6) {
  const [result, setResult] = useState<{ query: string; books: OpenLibraryBook[] } | null>(null);

  const normalizedQuery = query.trim();
  const isActive = normalizedQuery.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!isActive) return;

    const controller = new AbortController();

    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(
            normalizedQuery,
          )}&limit=${limit}&fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median,subject`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Open Library request failed");
        }

        const data: { docs?: OpenLibraryBook[] } = await response.json();

        setResult({ query: normalizedQuery, books: data.docs ?? [] });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setResult({ query: normalizedQuery, books: [] });
        }
      }
    }, 150);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isActive, normalizedQuery, limit]);

  const searched = isActive && result?.query === normalizedQuery;

  return {
    books: isActive ? (result?.books ?? []) : [],
    isLoading: isActive && !searched,
    searched,
  };
}
