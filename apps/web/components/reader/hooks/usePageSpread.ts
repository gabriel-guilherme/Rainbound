"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import type { PageSpread } from "@rainbound/core/preferences/rules";

import { calculateProgress } from "../readerUtils";
import { useAreaSize } from "./useAreaSize";
import type { ReaderEngineProps } from "../readerTypes";

/* "Duas se couber": a partir desta largura (px), com a área deitada. */
const SPREAD_MIN_WIDTH = 800;

/*
 * Primeira página da dupla que contém `page`. Com duas páginas, a capa
 * fica sozinha e depois vêm os pares (2-3, 4-5...), como no livro aberto.
 */
function spreadStart(page: number, twoPages: boolean) {
  if (!twoPages || page <= 1) return page;

  return page % 2 === 0 ? page : page - 1;
}

function spreadEnd(start: number, twoPages: boolean, totalPages: number) {
  return twoPages && start > 1 ? Math.min(start + 1, totalPages) : start;
}

type PagedCallbacks = Pick<ReaderEngineProps, "onPageChange" | "onProgressChange">;

/*
 * Uma ou duas páginas lado a lado (ComicReader, PdfReader): quais mostrar,
 * os passos de dupla em dupla e a posição para o Reader (a primeira página
 * da dupla, com o progresso contado até a última).
 */
export function usePageSpread({
  viewer,
  spread,
  totalPages,
  pageNumber,
  locatorPrefix,
  callbacksRef,
}: {
  viewer: HTMLElement | null;
  spread: PageSpread;
  totalPages: number;
  pageNumber: number;
  locatorPrefix: string;
  callbacksRef: RefObject<PagedCallbacks>;
}) {
  const area = useAreaSize(viewer);
  const isWide = area.width >= SPREAD_MIN_WIDTH && area.width > area.height;

  const twoPages = spread === "auto" && isWide && totalPages > 1;
  const start = spreadStart(Math.min(pageNumber, Math.max(totalPages, 1)), twoPages);
  const end = spreadEnd(start, twoPages, totalPages);

  /* Lido pelos passos (criados uma vez para os controles do Reader). */
  const layoutRef = useRef({ twoPages, totalPages });

  useEffect(() => {
    layoutRef.current = { twoPages, totalPages };
  });

  const nextPage = useCallback((page: number) => {
    const { twoPages, totalPages } = layoutRef.current;

    return Math.min(spreadEnd(spreadStart(page, twoPages), twoPages, totalPages) + 1, totalPages);
  }, []);

  const previousPage = useCallback((page: number) => {
    const { twoPages } = layoutRef.current;

    return Math.max(spreadStart(spreadStart(page, twoPages) - 1, twoPages), 1);
  }, []);

  useEffect(() => {
    if (!totalPages || start > totalPages) return;

    const percentage = calculateProgress(end, totalPages);

    callbacksRef.current.onPageChange({
      currentPage: start,
      totalPages,
      progress: percentage,
      atStart: start <= 1,
      atEnd: end >= totalPages,
      chapterTitle: "",
    });

    callbacksRef.current.onProgressChange({
      currentPosition: start - 1,
      totalPositions: totalPages,
      percentage,
      locator: `${locatorPrefix}:${start}`,
    });
  }, [start, end, totalPages, locatorPrefix, callbacksRef]);

  const shown = end > start ? [start, end] : [start];

  return { start, end, shown, nextPage, previousPage };
}
