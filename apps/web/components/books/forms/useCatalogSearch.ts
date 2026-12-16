"use client";

import { useEffect, useState } from "react";

import type { ContentType } from "@rainbound/db/enums";
import { MIN_QUERY_LENGTH, type CatalogMode, type CatalogResult } from "@rainbound/core/search/rules";

const DEBOUNCE_MS = 300;

type SearchState = { key: string; results: CatalogResult[]; error: string };

/*
 * Busca nos catálogos (/api/busca) enquanto a pessoa digita. Os
 * resultados anteriores ficam na tela até os novos chegarem; `searched`
 * diz se a busca do texto atual já terminou (para o "nada encontrado") e
 * `error`, se ela falhou (diferente de não achar nada).
 */
export function useCatalogSearch(query: string, type: ContentType, mode: CatalogMode = "work") {
  const [state, setState] = useState<SearchState | null>(null);

  const normalizedQuery = query.trim();
  const isActive = normalizedQuery.length >= MIN_QUERY_LENGTH;
  const key = `${mode}|${type}|${normalizedQuery}`;

  useEffect(() => {
    if (!isActive) return;

    const controller = new AbortController();

    const timeoutId = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: normalizedQuery, tipo: type, modo: mode === "series" ? "serie" : "obra" });
        const response = await fetch(`/api/busca?${params}`, { signal: controller.signal });
        const data: { results?: CatalogResult[]; error?: string } = await response.json();

        setState({ key, results: data.results ?? [], error: response.ok ? "" : (data.error ?? "A busca falhou.") });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setState({ key, results: [], error: "A busca falhou. Confira a conexão e tente de novo." });
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isActive, key, normalizedQuery, type, mode]);

  const searched = isActive && state?.key === key;

  return {
    results: isActive ? (state?.results ?? []) : [],
    isLoading: isActive && !searched,
    searched,
    error: searched ? state.error : "",
  };
}
