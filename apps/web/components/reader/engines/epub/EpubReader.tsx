"use client";

import { useEffect, useRef, useState } from "react";

import type { ReaderEngineProps } from "../../readerTypes";
import FileError from "../../FileError";
import ScrollRail from "@/components/common/ScrollRail";

import AutoScrollButton from "../../AutoScrollButton";
import { useAutoScroll } from "../../hooks/useAutoScroll";
import ReaderLoading from "../../ReaderLoading";
import type { AppliedDisplay, EpubCallbacks, EpubErrorKind, EpubRefs, Rendition } from "./epubUtils";
import { useEpubAppearance } from "./useEpubAppearance";
import { useEpubBook } from "./useEpubBook";
import { useEpubRendition } from "./useEpubRendition";

/*
 * EPUB (@likecoin/epub-ts): useEpubBook abre o livro uma vez,
 * useEpubRendition o desenha (refeito ao trocar Páginas/Rolagem) e
 * useEpubAppearance aplica tema, texto e margens. Aparece com fade quando a
 * posição salva termina de abrir; na Rolagem, tem rolagem automática.
 */
export default function EpubReader({
  bookId,
  bookUrl,
  locator,
  onReady,
  onPageChange,
  onProgressChange,
  onContentsChange,
  onTurnPage,
  onTap,
  zoom,
  theme,
  epub,
  strip,
  controlsHidden = false,
}: ReaderEngineProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorKind, setErrorKind] = useState<EpubErrorKind>("file");
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const autoScroll = useAutoScroll(scroller, strip.autoScrollSpeed);

  const callbacks: EpubCallbacks = {
    onReady,
    onPageChange,
    onProgressChange,
    onContentsChange,
    onTurnPage,
    onTap: () => {
      autoScroll.pause();
      onTap?.();
    },
    onShown: () => setStatus("ready"),
    onError: (kind) => {
      setErrorKind(kind);
      setStatus("error");
    },
    onScroller: setScroller,
  };

  const areaRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const appliedRef = useRef<AppliedDisplay | null>(null);
  const lastCfiRef = useRef<string | null>(null);
  const relayoutRef = useRef(0);
  const displayRef = useRef({ zoom, theme, epub });
  const callbacksRef = useRef(callbacks);

  const refs: EpubRefs = {
    areaRef,
    viewerRef,
    renditionRef,
    appliedRef,
    lastCfiRef,
    relayoutRef,
    displayRef,
    callbacksRef,
  };

  useEffect(() => {
    displayRef.current = { zoom, theme, epub };
    callbacksRef.current = callbacks;
  });

  /*
   * O locator só é usado para abrir o livro na posição salva; mudanças
   * posteriores não devem recarregar o livro.
   */
  const initialLocatorRef = useRef(locator);

  const { loaded, retry } = useEpubBook(bookId, bookUrl, callbacksRef);

  useEpubRendition(loaded, epub.epubFlow, initialLocatorRef, refs);
  useEpubAppearance(status === "ready", { zoom, theme, epub }, refs);

  return (
    <div ref={areaRef} className="group/overlay-scroll relative flex h-full w-full min-w-0 justify-center">
      <div
        ref={viewerRef}
        className={[
          "h-full max-w-full overflow-hidden transition-opacity duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
          status === "ready" ? "" : "opacity-0",
        ].join(" ")}
      />

      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />

      {scroller && (
        <AutoScrollButton playing={autoScroll.playing} onToggle={autoScroll.toggle} hidden={controlsHidden} />
      )}

      {status === "loading" && (
        <ReaderLoading className="absolute inset-0">Abrindo EPUB...</ReaderLoading>
      )}

      {status === "error" && (
        <div className="absolute inset-0 bg-darkest">
          <FileError
            title="Não foi possível abrir o EPUB."
            message={
              errorKind === "download"
                ? "Não foi possível baixar o arquivo. Verifique a conexão."
                : "O arquivo pode estar corrompido ou fora do padrão EPUB."
            }
            onRetry={() => {
              setStatus("loading");
              retry();
            }}
          />
        </div>
      )}
    </div>
  );
}
