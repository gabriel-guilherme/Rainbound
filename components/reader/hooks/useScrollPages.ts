"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { calculateProgress } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";

/* A página atual é a que passa por esta altura da tela (fração de cima para baixo). */
const READING_LINE = 0.3;
/* "Próxima"/"anterior" (setas, teclado): quanto da tela rola de uma vez. */
const SCROLL_STEP = 0.85;

type ScrollCallbacks = Pick<ReaderEngineProps, "onReady" | "onPageChange" | "onProgressChange">;

/*
 * Leitura em rolagem vertical (WebtoonReader e PdfScrollReader): as
 * páginas uma embaixo da outra, num elemento que rola. Lê a página atual
 * (a que cruza a linha de leitura; a última no fim), volta à página salva
 * quando as de cima já têm altura (`isSized`), entrega os controles ao
 * Reader (setas e teclado rolam uma tela; saltos vão à página) e avisa a
 * posição com o locator do formato (`locatorPrefix`: "cbz-page",
 * "pdf-page"). Até voltar à página salva, nada é informado (não salvar a
 * página 1 por engano).
 */
export function useScrollPages({
  totalPages,
  initialPage,
  locatorPrefix,
  parseLocator,
  isSized,
  callbacksRef,
}: {
  totalPages: number;
  initialPage: number;
  locatorPrefix: string;
  parseLocator: (locator: string) => number;
  /* A página (índice) já tem a altura final (imagem carregada, tamanho conhecido). */
  isSized: (index: number) => boolean;
  callbacksRef: RefObject<ScrollCallbacks>;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  /* O mesmo elemento, em estado: a barra do app (ScrollRail) se prende a ele. */
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  /* Estável: uma função nova a cada render soltaria e prenderia a área de novo. */
  const attachScroller = useCallback((element: HTMLDivElement | null) => {
    scrollRef.current = element;
    setScroller(element);
  }, []);

  const pageRefs = useRef<(HTMLElement | null)[]>([]);
  const isSizedRef = useRef(isSized);

  useEffect(() => {
    isSizedRef.current = isSized;
  });

  const [restored, setRestored] = useState(false);
  const [position, setPosition] = useState({ page: 1, atTop: true, atBottom: false });

  const scrollToPage = useCallback(
    (page: number, behavior: ScrollBehavior = "auto") => {
      const target = pageRefs.current[Math.min(Math.max(page, 1), totalPages) - 1];

      scrollRef.current?.scrollTo({ top: target?.offsetTop ?? 0, behavior });
    },
    [totalPages],
  );

  const measure = useCallback(() => {
    const element = scrollRef.current;

    if (!element || !totalPages) return;

    const line = element.scrollTop + element.clientHeight * READING_LINE;
    let page = 1;

    for (let index = 0; index < totalPages; index++) {
      const target = pageRefs.current[index];

      if (!target || target.offsetTop > line) break;
      page = index + 1;
    }

    const atTop = element.scrollTop <= 4;
    const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 4;

    const next = { page: atBottom ? totalPages : page, atTop, atBottom };

    /*
     * Só grava se mudou: medir a cada quadro (rolagem automática) com um
     * objeto novo avisaria o Reader sem parar.
     */
    setPosition((previous) =>
      previous.page === next.page && previous.atTop === next.atTop && previous.atBottom === next.atBottom
        ? previous
        : next,
    );
  }, [totalPages]);

  /* Volta à página salva quando as de cima já têm altura. */
  const tryRestore = useCallback(() => {
    if (restored || !totalPages) return;

    const target = Math.min(Math.max(initialPage, 1), totalPages);

    for (let index = 0; index < target - 1; index++) {
      if (!isSizedRef.current(index)) return;
    }

    scrollToPage(target);
    setRestored(true);
    measure();
  }, [restored, totalPages, initialPage, scrollToPage, measure]);

  useEffect(() => {
    tryRestore();
  }, [tryRestore]);

  /* Entrega o controle ao Reader quando as páginas estão prontas. */
  useEffect(() => {
    if (!totalPages) return;

    const step = (sign: 1 | -1) => {
      const element = scrollRef.current;

      element?.scrollBy({ top: sign * element.clientHeight * SCROLL_STEP, behavior: "smooth" });
    };

    callbacksRef.current.onReady({
      previous: () => step(-1),
      next: () => step(1),
      goToPage: (page) => scrollToPage(page),
      goToLocator: (target) => scrollToPage(parseLocator(target)),
    });
  }, [totalPages, scrollToPage, parseLocator, callbacksRef]);

  /* Rolagem: mede no próximo quadro, no máximo uma vez por quadro. */
  useEffect(() => {
    const element = scrollRef.current;

    if (!element || !restored) return;

    let frame = 0;
    const handleScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    element.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [restored, measure, scroller]);

  useEffect(() => {
    if (!restored || !totalPages) return;

    const { page, atTop, atBottom } = position;
    const percentage = calculateProgress(page, totalPages);

    callbacksRef.current.onPageChange({
      currentPage: page,
      totalPages,
      progress: percentage,
      atStart: atTop,
      atEnd: atBottom,
      chapterTitle: "",
    });

    callbacksRef.current.onProgressChange({
      currentPosition: page - 1,
      totalPositions: totalPages,
      percentage,
      locator: `${locatorPrefix}:${page}`,
    });
  }, [position, restored, totalPages, locatorPrefix, callbacksRef]);

  return { attachScroller, scroller, pageRefs, tryRestore, currentPage: position.page };
}
