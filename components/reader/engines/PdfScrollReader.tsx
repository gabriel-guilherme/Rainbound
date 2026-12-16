"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";

import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

import ScrollRail from "@/components/common/ScrollRail";

import FileError from "../FileError";
import { useAreaSize } from "../hooks/useAreaSize";
import { DEFAULT_PDF_ASPECT, firstPageAspect, pdfErrorMessage, usePdfFile } from "../hooks/usePdfFile";
import { useScrollPages } from "../hooks/useScrollPages";
import { getPdfPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Largura das páginas com zoom 100% (no máximo; menos se a área for menor). */
const STRIP_WIDTH = 900;
/* Espaço em volta das páginas, descontado da largura da área. */
const SIDE_PADDING = 32;
/* Páginas desenhadas antes e depois da atual (as outras só guardam a altura). */
const RENDER_AROUND = 2;

/*
 * Leitor de PDF em rolagem ("Rolagem" nas Configurações): as páginas uma
 * embaixo da outra, em rolagem vertical contínua (posição, volta à página
 * salva e controles em useScrollPages). Todas ocupam a altura certa desde
 * o início (pela proporção da primeira página), mas só as perto da atual
 * são desenhadas pelo pdf.js. O locator é o mesmo do PdfReader
 * (`pdf-page:N`): trocar de modo não perde o lugar.
 */
export default function PdfScrollReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
}: ReaderEngineProps) {
  const { file, loadError, setLoadError, retryKey, retry } = usePdfFile(bookId, bookUrl);
  const [numPages, setNumPages] = useState(0);
  /* Largura / altura da primeira página; null até chegar (sem ela, não dá para reservar a altura). */
  const [aspect, setAspect] = useState<number | null>(null);
  const [initialPage] = useState(() => getPdfPage(locator));


  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  /* Com a proporção, todas as páginas já têm a altura final. */
  const isSized = useCallback(() => aspect !== null, [aspect]);

  const { attachScroller, scroller, pageRefs, currentPage } = useScrollPages({
    totalPages: aspect === null ? 0 : numPages,
    initialPage,
    locatorPrefix: "pdf-page",
    parseLocator: getPdfPage,
    isSized,
    callbacksRef,
  });

  const { width: areaWidth } = useAreaSize(scroller);

  if (loadError) {
    return <FileError title="Não foi possível abrir o PDF." message={pdfErrorMessage(loadError)} onRetry={retry} />;
  }

  const pageWidth = Math.floor(Math.min(Math.max(areaWidth - SIDE_PADDING, 0), STRIP_WIDTH) * zoom);
  const pageHeight = Math.floor(pageWidth / (aspect ?? DEFAULT_PDF_ASPECT));

  return (
    <div className="group/overlay-scroll relative h-full w-full">
      <div ref={attachScroller} className="h-full w-full overflow-auto scrollbar-none">
        {!file ? (
          <ReaderLoading>Abrindo PDF...</ReaderLoading>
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
            loading={<ReaderLoading>Abrindo PDF...</ReaderLoading>}
            className="mx-auto flex w-max min-w-full flex-col items-center gap-4 py-4"
          >
            {aspect !== null &&
              pageWidth > 0 &&
              Array.from({ length: numPages }, (_, index) => (
                <div
                  key={index}
                  ref={(element) => {
                    pageRefs.current[index] = element;
                  }}
                  style={{ width: pageWidth, height: pageHeight }}
                  className="relative shrink-0 bg-contrast/5"
                >
                  {Math.abs(index + 1 - currentPage) <= RENDER_AROUND && (
                    <Page
                      pageNumber={index + 1}
                      width={pageWidth}
                      className="reader-pdf-page shadow-2xl shadow-black/60"
                      loading={null}
                    />
                  )}
                </div>
              ))}
          </Document>
        )}
      </div>

      {/* A barra do app, na borda direita. */}
      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />
    </div>
  );
}
