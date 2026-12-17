"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Document, Page } from "react-pdf";

import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";

import ScrollRail from "@/components/common/ScrollRail";

import AutoScrollButton from "../AutoScrollButton";
import FileError from "../FileError";
import { useAreaSize } from "../hooks/useAreaSize";
import { useAutoScroll } from "../hooks/useAutoScroll";
import { DEFAULT_PDF_ASPECT, firstPageAspect, pdfErrorMessage, usePdfFile } from "../hooks/usePdfFile";
import { useScrollPages } from "../hooks/useScrollPages";
import { getPdfPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";
import { STRIP_GAP_PX } from "../stripOptions";

/* Largura das páginas com zoom 100% na "Tira" (no máximo; menos se a área for menor). */
const STRIP_WIDTH = 900;
/* Espaço em volta das páginas, descontado da largura da área. */
const SIDE_PADDING = 32;
/* Páginas desenhadas antes e depois da atual (as outras só guardam a altura). */
const RENDER_AROUND = 2;

/*
 * PDF em rolagem: todas as páginas reservam a altura certa desde o início
 * (pela proporção da primeira), mas só as perto da atual são desenhadas.
 * Largura, espaço entre páginas e rolagem automática são os da rolagem de
 * imagens (iguais aos do webtoon). As páginas aparecem com fade quando a
 * primeira termina de ser desenhada.
 */
export default function PdfScrollReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  zoom,
  strip,
  controlsHidden = false,
}: ReaderEngineProps) {
  const { file, loadError, setLoadError, retryKey, retry } = usePdfFile(bookId, bookUrl);
  const [numPages, setNumPages] = useState(0);
  /* Largura / altura da primeira página; null até chegar (sem ela, não dá para reservar a altura). */
  const [aspect, setAspect] = useState<number | null>(null);
  const [initialPage] = useState(() => getPdfPage(locator));
  const [rendered, setRendered] = useState(false);

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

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
  const autoScroll = useAutoScroll(scroller, strip.autoScrollSpeed);

  if (loadError) {
    return <FileError title="Não foi possível abrir o PDF." message={pdfErrorMessage(loadError)} onRetry={retry} />;
  }

  const available = Math.max(areaWidth - SIDE_PADDING, 0);
  const pageWidth = Math.floor((strip.stripWidth === "full" ? available : Math.min(available, STRIP_WIDTH)) * zoom);
  const pageHeight = Math.floor(pageWidth / (aspect ?? DEFAULT_PDF_ASPECT));

  return (
    <div
      className="group/overlay-scroll relative h-full w-full"
      /* Tocar ou arrastar (nas páginas ou na barra) pausa a rolagem automática. */
      onPointerDownCapture={(event) => {
        if (!(event.target as Element).closest("[data-auto-scroll]")) autoScroll.pause();
      }}
    >
      <div ref={attachScroller} className="h-full w-full overflow-auto scrollbar-none">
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
            className="mx-auto w-max min-w-full"
          >
            <div
              className={[
                "flex flex-col items-center py-4 transition-opacity duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
                rendered ? "" : "opacity-0",
              ].join(" ")}
              style={{ gap: STRIP_GAP_PX[strip.stripGap] }}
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
                        className="reader-pdf-page reader-page-shadow"
                        loading={null}
                        onRenderSuccess={() => setRendered(true)}
                      />
                    )}
                  </div>
                ))}
            </div>
          </Document>
        )}
      </div>

      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />

      {numPages > 0 && (
        <AutoScrollButton playing={autoScroll.playing} onToggle={autoScroll.toggle} hidden={controlsHidden} />
      )}
    </div>
  );
}
