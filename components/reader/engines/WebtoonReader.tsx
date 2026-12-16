"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import ScrollRail from "@/components/common/ScrollRail";

import FileError from "../FileError";
import { comicErrorMessage, useComicPages } from "../hooks/useComicPages";
import { useScrollPages } from "../hooks/useScrollPages";
import { getComicPage } from "../readerUtils";
import type { ReaderEngineProps } from "../readerTypes";
import ReaderLoading from "../ReaderLoading";

/* Largura da tira com zoom 100% (webtoons são feitos para a tela do celular). */
const STRIP_WIDTH = 720;
/* Páginas depois da salva que carregam logo, para a volta ao ponto não pular. */
const EAGER_AFTER = 2;

/*
 * Leitor em rolagem do CBZ (webtoon, e quadrinhos com "Rolagem"): as
 * páginas uma embaixo da outra, sem espaço, em rolagem vertical contínua
 * (posição, volta à página salva e controles em useScrollPages). O
 * locator é o mesmo do ComicReader (`cbz-page:N`), então dá para trocar o
 * tipo do livro ou o modo de leitura sem perder o progresso.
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

  function handleLoad(index: number) {
    loadedRef.current.add(index);
    setLoaded(new Set(loadedRef.current));
    tryRestore();
  }

  if (status === "error") {
    return (
      <FileError title="Não foi possível abrir o webtoon." message={comicErrorMessage(errorKind)} onRetry={retry} />
    );
  }

  if (status === "loading") {
    return <ReaderLoading>Abrindo webtoon...</ReaderLoading>;
  }

  const eagerUntil = initialPage + EAGER_AFTER;

  return (
    <div className="group/overlay-scroll relative h-full w-full">
      <div ref={attachScroller} className="h-full w-full overflow-y-auto overflow-x-hidden scrollbar-none">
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

      {/* A barra do app, na borda direita. */}
      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />
    </div>
  );
}
