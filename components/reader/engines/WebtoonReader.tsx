"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import ScrollRail from "@/components/common/ScrollRail";

import FileError from "../FileError";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { calculateProgress, getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Largura da tira com zoom 100% (webtoons são feitos para a tela do celular). */
const STRIP_WIDTH = 720;
/* A página atual é a que passa por esta altura da tela (fração de cima para baixo). */
const READING_LINE = 0.3;
/* "Próxima"/"anterior" (setas, teclado): quanto da tela rola de uma vez. */
const SCROLL_STEP = 0.85;
/* Páginas depois da salva que carregam logo, para a volta ao ponto não pular. */
const EAGER_AFTER = 2;

/*
 * Leitor de webtoon em CBZ: as páginas uma embaixo da outra, sem espaço,
 * em rolagem vertical contínua. A página atual é a que cruza a linha de
 * leitura; o locator é o mesmo do ComicReader (`cbz-page:N`), então dá
 * para trocar o tipo do livro sem perder o progresso.
 */
export default function WebtoonReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
}: ReaderEngineProps) {
  const { pages, status, errorKind, retry } = useComicPages(bookId, bookUrl);
  const totalPages = pages.length;

  const scrollRef = useRef<HTMLDivElement>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const attachScroller = useCallback((element: HTMLDivElement | null) => {
    scrollRef.current = element;
    setScroller(element);
  }, []);
  const pageRefs = useRef<(HTMLImageElement | null)[]>([]);
  const loadedRef = useRef(new Set<number>());
  const [initialPage] = useState(() => getComicPage(locator));

  const [loaded, setLoaded] = useState<Set<number>>(new Set());
  /* Até voltar à página salva, nada é informado (não salvar a página 1 por engano). */
  const [restored, setRestored] = useState(false);
  const [position, setPosition] = useState({ page: 1, atTop: true, atBottom: false });

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  const scrollToPage = useCallback(
    (page: number, behavior: ScrollBehavior = "auto") => {
      const target = pageRefs.current[Math.min(Math.max(page, 1), totalPages) - 1];

      scrollRef.current?.scrollTo({ top: target?.offsetTop ?? 0, behavior });
    },
    [totalPages],
  );

  /* Lê a posição: a página que cruza a linha de leitura, ou a última no fim da tira. */
  const measure = useCallback(() => {
    const element = scrollRef.current;

    if (!element || !totalPages) return;

    const line = element.scrollTop + element.clientHeight * READING_LINE;
    let page = 1;

    for (let index = 0; index < totalPages; index++) {
      const image = pageRefs.current[index];

      if (!image || image.offsetTop > line) break;
      page = index + 1;
    }

    const atTop = element.scrollTop <= 4;
    const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 4;

    setPosition({ page: atBottom ? totalPages : page, atTop, atBottom });
  }, [totalPages]);

  /* Volta à página salva quando as de cima já têm altura (carregaram). */
  const tryRestore = useCallback(() => {
    if (restored || !totalPages) return;

    const target = Math.min(Math.max(initialPage, 1), totalPages);

    for (let index = 0; index < target - 1; index++) {
      if (!loadedRef.current.has(index)) return;
    }

    scrollToPage(target);
    setRestored(true);
    measure();
  }, [restored, totalPages, initialPage, scrollToPage, measure]);

  useEffect(() => {
    tryRestore();
  }, [tryRestore]);

  function handleLoad(index: number) {
    loadedRef.current.add(index);
    setLoaded(new Set(loadedRef.current));
    tryRestore();
  }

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
      goToLocator: (target) => scrollToPage(getComicPage(target)),
    });
  }, [totalPages, scrollToPage]);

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
  }, [restored, measure]);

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
      locator: `cbz-page:${page}`,
    });
  }, [position, restored, totalPages]);

  if (status === "error") {
    return (
      <FileError title="Não foi possível abrir o webtoon." message={comicErrorMessage(errorKind)} onRetry={retry} />
    );
  }

  if (status === "loading") {
    return (
      <ReaderLoading>Abrindo webtoon...</ReaderLoading>
    );
  }

  const eagerUntil = initialPage + EAGER_AFTER;

  return (
    <div className="group/overlay-scroll relative h-full w-full">
      <div
        ref={attachScroller}
        className="h-full w-full overflow-y-auto overflow-x-hidden scrollbar-none"
      >
        <div className="relative mx-auto flex flex-col" style={{ width: `min(100%, ${STRIP_WIDTH * zoom}px)` }}>
          {pages.map((url, index) => (
            // Blob URL local: next/image não otimiza esse tipo de origem.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={url}
              ref={(element) => {
                pageRefs.current[index] = element;
              }}
              src={url}
              alt={`Página ${index + 1} de ${totalPages}`}
              loading={index < eagerUntil ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => handleLoad(index)}
              className={["block h-auto w-full", loaded.has(index) ? "" : "min-h-[60vh]"].join(" ")}
            />
          ))}
        </div>
      </div>

      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />
    </div>
  );
}
