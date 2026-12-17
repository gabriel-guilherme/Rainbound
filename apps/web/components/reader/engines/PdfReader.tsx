"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";

import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

import ScrollRail from "@/components/common/ScrollRail";

import FileError from "../FileError";
import { usePageSpread } from "../hooks/usePageSpread";
import { useAreaSize } from "../hooks/useAreaSize";
import { DEFAULT_PDF_ASPECT, firstPageAspect, pdfErrorMessage, usePdfFile } from "../hooks/usePdfFile";
import { getPdfPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Espaço em volta das páginas (p-4), descontado da área. */
const FRAME_PADDING = 32;
const MIN_PAGE_WIDTH = 120;

/*
 * PDF paginado: uma página ou duas lado a lado, com o ajuste escolhido
 * (pela proporção das páginas do arquivo) e o zoom por cima. Aparece com
 * fade quando a primeira página termina de ser desenhada; com zoom, rola
 * com a barra do app.
 */
export default function PdfReader({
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
  const { file, loadError, setLoadError, retryKey, retry } = usePdfFile(bookId, bookUrl);
  const [numPages, setNumPages] = useState(0);
  /*
   * Largura / altura da primeira página; null até chegar. As páginas só são
   * desenhadas com ela (desenhar antes com outra proporção faria o pdf.js
   * desenhar de novo, cancelando o primeiro).
   */
  const [aspect, setAspect] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(() => getPdfPage(locator));
  const [rendered, setRendered] = useState(false);

  const [viewer, setViewer] = useState<HTMLDivElement | null>(null);
  const area = useAreaSize(viewer);

  /* Callbacks em ref: o Reader os recria a cada render. */
  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  const { start, shown, nextPage, previousPage } = usePageSpread({
    viewer,
    spread: pages.spread,
    totalPages: numPages,
    pageNumber,
    locatorPrefix: "pdf-page",
    callbacksRef,
  });

  useEffect(() => {
    if (!numPages) return;

    const clamp = (page: number) => Math.min(Math.max(page, 1), numPages);

    callbacksRef.current.onReady({
      previous: () => setPageNumber(previousPage),
      next: () => setPageNumber(nextPage),
      goToPage: (page) => setPageNumber(clamp(page)),
      goToLocator: (locator) => setPageNumber(clamp(getPdfPage(locator))),
    });

    /* Locator salvo pode apontar além do fim (arquivo trocado). */
    setPageNumber((page) => clamp(page));
  }, [numPages, nextPage, previousPage]);

  /* Com zoom ou ajuste que rola, cada página nova começa do começo. */
  useEffect(() => {
    viewer?.scrollTo({ top: 0, left: 0 });
  }, [viewer, start]);

  if (loadError) {
    return <FileError title="Não foi possível abrir o PDF." message={pdfErrorMessage(loadError)} onRetry={retry} />;
  }

  /* Direita para a esquerda: a primeira página da dupla fica à direita. */
  const ordered = direction === "rtl" ? [...shown].reverse() : shown;

  const availableWidth = (area.width - FRAME_PADDING) / ordered.length;
  const availableHeight = area.height - FRAME_PADDING;
  const fitted =
    pages.fit === "width"
      ? availableWidth
      : pages.fit === "height"
        ? availableHeight * (aspect ?? DEFAULT_PDF_ASPECT)
        : Math.min(availableWidth, availableHeight * (aspect ?? DEFAULT_PDF_ASPECT));
  const pageWidth = Math.max(Math.floor(fitted), MIN_PAGE_WIDTH);

  return (
    <div className="group/overlay-scroll relative flex h-full min-h-0 w-full flex-col">
      <div
        ref={setViewer}
        className="z-0 flex min-h-0 min-w-0 flex-1 items-start justify-start overflow-auto scrollbar-none"
      >
        <div className="flex min-h-full w-max min-w-full shrink-0 items-center justify-center p-4">
          {!file ? (
            <ReaderLoading className="absolute inset-0">Abrindo PDF...</ReaderLoading>
          ) : (
            <Document
              key={retryKey}
              file={file}
              onLoadSuccess={(pdf) => {
                setNumPages(pdf.numPages);
                void firstPageAspect(pdf).then(setAspect);
              }}
              onLoadError={(error) => {
                console.error("Erro ao abrir PDF:", error);
                setLoadError("file");
              }}
              loading={<ReaderLoading className="absolute inset-0">Abrindo PDF...</ReaderLoading>}
              className={[
                "flex transition-opacity duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                rendered ? "" : "opacity-0",
              ].join(" ")}
            >
              {/*
                * Na dupla, as páginas se encostam no meio, como o livro aberto.
                * Só depois de medir a área e saber a proporção (senão a página
                * nasceria com outro tamanho e seria desenhada de novo).
                */}
              {area.width > 0 &&
                aspect !== null &&
                ordered.map((page) => (
                <Page
                  key={page}
                  pageNumber={page}
                  scale={zoom}
                  width={pageWidth}
                  className="reader-pdf-page reader-page-shadow"
                  loading={null}
                  onRenderSuccess={() => setRendered(true)}
                />
                ))}
            </Document>
          )}
        </div>
      </div>

      <ScrollRail target={viewer} axis="y" thickness={8} className="inset-y-1 right-1" />
      <ScrollRail target={viewer} axis="x" thickness={8} className="inset-x-1 bottom-1" />
    </div>
  );
}
