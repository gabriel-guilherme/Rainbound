"use client";

import { useEffect, useRef, useState } from "react";

import type { ReaderEngineProps } from "../../readerTypes";
import FileError from "../../FileError";
import ScrollRail from "@/components/common/ScrollRail";

import ReaderLoading from "../../ReaderLoading";
import type { AppliedDisplay, EpubCallbacks, EpubErrorKind, EpubRefs, Rendition } from "./epubUtils";
import { useEpubAppearance } from "./useEpubAppearance";
import { useEpubBook } from "./useEpubBook";
import { useEpubRendition } from "./useEpubRendition";

/*
 * Leitor de EPUB (@likecoin/epub-ts), em três partes:
 * - useEpubBook: baixa e abre o livro uma vez (locations, sumário);
 * - useEpubRendition: desenha o livro, refeito ao trocar Páginas/Rolagem;
 * - useEpubAppearance: tema, texto, margens e tamanho da área na
 *   rendition já montada.
 * Regras do tema e da moldura em epubTheme.ts; locations e posição atual
 * em epubLocations.ts.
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
  zoom,
  theme,
  epub,
}: ReaderEngineProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errorKind, setErrorKind] = useState<EpubErrorKind>("file");
  /* Área que rola no modo Rolagem, para a barra do app. */
  const [scroller, setScroller] = useState<HTMLElement | null>(null);

  const callbacks: EpubCallbacks = {
    onReady,
    onPageChange,
    onProgressChange,
    onContentsChange,
    onTurnPage,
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
  const displayRef = useRef({ zoom, theme, epub });
  const callbacksRef = useRef(callbacks);

  const refs: EpubRefs = {
    areaRef,
    viewerRef,
    renditionRef,
    appliedRef,
    lastCfiRef,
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
      <div ref={viewerRef} className="h-full max-w-full overflow-hidden" />

      {/* Rolagem: a barra do app, na borda direita da área. */}
      <ScrollRail target={scroller} axis="y" thickness={8} className="inset-y-1 right-1" />

      {status === "loading" && (
        <ReaderLoading className="absolute inset-0">Abrindo livro...</ReaderLoading>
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
