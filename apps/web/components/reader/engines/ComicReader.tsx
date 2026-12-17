"use client";

import { useEffect, useRef, useState } from "react";

import ScrollRail from "@/components/common/ScrollRail";

import FileError from "../FileError";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { usePageSpread } from "../hooks/usePageSpread";
import { getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/*
 * CBZ paginado: uma página ou duas lado a lado, com o ajuste escolhido e o
 * zoom por cima (rola com a barra do app). Na rolagem (e no webtoon), o
 * Reader usa o WebtoonReader.
 */
export default function ComicReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
  pages,
  direction,
}: ReaderEngineProps) {
  /* `files`: uma URL local por página do arquivo. */
  const { pages: files, status, errorKind, retry } = useComicPages(bookId, bookUrl);
  const [pageNumber, setPageNumber] = useState(() => getComicPage(locator));

  const [viewer, setViewer] = useState<HTMLDivElement | null>(null);

  const totalPages = files.length;

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  const { start, end, shown, nextPage, previousPage } = usePageSpread({
    viewer,
    spread: pages.spread,
    totalPages,
    pageNumber,
    locatorPrefix: "cbz-page",
    callbacksRef,
  });

  useEffect(() => {
    if (!totalPages) return;

    const clamp = (page: number) => Math.min(Math.max(page, 1), totalPages);

    callbacksRef.current.onReady({
      previous: () => setPageNumber(previousPage),
      next: () => setPageNumber(nextPage),
      goToPage: (page) => setPageNumber(clamp(page)),
      goToLocator: (locator) => setPageNumber(clamp(getComicPage(locator))),
    });

    setPageNumber((page) => clamp(page));
  }, [totalPages, nextPage, previousPage]);

  /* Com zoom ou ajuste que rola, cada página nova começa do começo. */
  useEffect(() => {
    viewer?.scrollTo({ top: 0, left: 0 });
  }, [viewer, start]);

  if (status === "error") {
    return (
      <FileError
        title="Não foi possível abrir o CBZ."
        message={comicErrorMessage(errorKind)}
        onRetry={retry}
      />
    );
  }

  if (status === "loading") {
    return <ReaderLoading>Abrindo CBZ...</ReaderLoading>;
  }

  /* Direita para a esquerda: a primeira página da dupla fica à direita. */
  const ordered = direction === "rtl" ? [...shown].reverse() : shown;
  const isPair = ordered.length === 2;
  const fit = pages.fit;
  const next = files[end];

  /*
   * 100% = o ajuste escolhido. Acima disso a área cresce e o contêiner
   * rola (centralizar com flex cortaria a borda esquerda).
   */
  const frameStyle =
    fit === "page"
      ? { width: `${zoom * 100}%`, height: `${zoom * 100}%` }
      : fit === "width"
        ? { width: `${zoom * 100}%` }
        : { height: `${zoom * 100}%` };

  const frameClass = [
    "reader-page-in flex justify-center p-2 sm:p-4",
    fit === "page" ? "min-h-full min-w-full" : "",
    fit === "width" ? "min-w-full items-start" : "",
    fit === "height" ? "w-max min-w-full items-stretch" : "",
  ].join(" ");

  /* Na dupla, as páginas se encostam no meio, como o livro aberto. */
  function imageClass(index: number) {
    if (fit === "width") return isPair ? "h-fit w-1/2" : "h-fit w-full";
    if (fit === "height") return "h-full w-auto max-w-none";

    const side = !isPair ? "" : index === 0 ? "object-right" : "object-left";

    return `h-full min-w-0 object-contain ${isPair ? "w-1/2" : "w-full"} ${side}`;
  }

  return (
    <div className="group/overlay-scroll relative h-full w-full">
      <div ref={setViewer} className="h-full w-full overflow-auto scrollbar-none">
        <div className={frameClass} style={frameStyle}>
          {ordered.map((page, index) => (
            // Blob URL local: next/image não otimiza esse tipo de origem.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={files[page - 1]}
              src={files[page - 1]}
              alt={`Página ${page} de ${totalPages}`}
              className={`reader-page-shadow ${imageClass(index)}`}
            />
          ))}
        </div>

        {/* Pré-carrega a próxima página. */}
        {next && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={next} alt="" aria-hidden="true" className="hidden" />
        )}
      </div>

      <ScrollRail target={viewer} axis="y" thickness={8} className="inset-y-1 right-1" />
      <ScrollRail target={viewer} axis="x" thickness={8} className="inset-x-1 bottom-1" />
    </div>
  );
}
