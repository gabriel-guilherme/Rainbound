"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import ScrollRail from "@/components/common/ScrollRail";

import AutoScrollButton from "../AutoScrollButton";
import FileError from "../FileError";
import { useAutoScroll } from "../hooks/useAutoScroll";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { useScrollPages } from "../hooks/useScrollPages";
import { STRIP_GAP_PX } from "../stripOptions";
import { getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Largura da tira com zoom 100% (webtoons são feitos para a tela do celular). */
const STRIP_WIDTH = 720;
/* Páginas depois da salva que carregam logo, para a volta ao ponto não pular. */
const EAGER_AFTER = 2;

/*
 * CBZ em rolagem (webtoon e quadrinhos com "Rolagem"), com largura da tira,
 * espaço entre páginas e rolagem automática (useAutoScroll). Mesmo locator
 * do ComicReader (`cbz-page:N`).
 */
export default function WebtoonReader({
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
  const { pages, status, errorKind, retry } = useComicPages(bookId, bookUrl);
  const totalPages = pages.length;

  const loadedRef = useRef(new Set<number>());
  const [loaded, setLoaded] = useState<Set<number>>(new Set());
  const [initialPage] = useState(() => getComicPage(locator));

  const callbacksRef = useRef({ onReady, onPageChange, onProgressChange });

  useEffect(() => {
    callbacksRef.current = { onReady, onPageChange, onProgressChange };
  });

  /* A altura da imagem só é a final depois que ela carrega. */
  const isSized = useCallback((index: number) => loadedRef.current.has(index), []);

  const { attachScroller, scroller, pageRefs, tryRestore } = useScrollPages({
    totalPages,
    initialPage,
    locatorPrefix: "cbz-page",
    parseLocator: getComicPage,
    isSized,
    callbacksRef,
  });

  const autoScroll = useAutoScroll(scroller, strip.autoScrollSpeed);

  function handleLoad(index: number) {
    loadedRef.current.add(index);
    setLoaded(new Set(loadedRef.current));
    tryRestore();
  }

  if (status === "error") {
    return (
      <FileError title="Não foi possível abrir o CBZ." message={comicErrorMessage(errorKind)} onRetry={retry} />
    );
  }

  if (status === "loading") {
    return <ReaderLoading>Abrindo CBZ...</ReaderLoading>;
  }

  const eagerUntil = initialPage + EAGER_AFTER;

  const width = strip.stripWidth === "full" ? `${zoom * 100}%` : `min(100%, ${STRIP_WIDTH * zoom}px)`;

  return (
    <div
      className="group/overlay-scroll relative h-full w-full"
      /* Tocar ou arrastar (na tira ou na barra) pausa a rolagem automática. */
      onPointerDownCapture={(event) => {
        if (!(event.target as Element).closest("[data-auto-scroll]")) autoScroll.pause();
      }}
    >
      <div ref={attachScroller} className="h-full w-full overflow-y-auto overflow-x-auto scrollbar-none">
        <div
          className="reader-page-in relative mx-auto flex flex-col"
          style={{ width, minWidth: strip.stripWidth === "full" ? "100%" : undefined, gap: STRIP_GAP_PX[strip.stripGap] }}
        >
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

      <AutoScrollButton playing={autoScroll.playing} onToggle={autoScroll.toggle} hidden={controlsHidden} />
    </div>
  );
}
