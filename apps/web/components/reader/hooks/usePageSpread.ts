"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import type { PageSpread } from "@rainbound/core/preferences/rules";
import { nextSpreadPage, pagedPosition, previousSpreadPage, SPREAD_MIN_WIDTH, spreadEnd, spreadStart } from "@rainbound/core/reading/readerRules";

import { useAreaSize } from "./useAreaSize";
import type { ReaderEngineProps } from "../readerTypes";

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

    return nextSpreadPage(page, twoPages, totalPages);
  }, []);

  const previousPage = useCallback((page: number) => {
    return previousSpreadPage(page, layoutRef.current.twoPages);
  }, []);

  useEffect(() => {
    if (!totalPages || start > totalPages) return;

    const { pageInfo, progress } = pagedPosition(start, end, totalPages, locatorPrefix);

    callbacksRef.current.onPageChange(pageInfo);
    callbacksRef.current.onProgressChange(progress);
  }, [start, end, totalPages, locatorPrefix, callbacksRef]);

  const shown = end > start ? [start, end] : [start];

  return { start, end, shown, nextPage, previousPage };
}
