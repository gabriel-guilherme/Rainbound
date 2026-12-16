import type ePub from "@likecoin/epub-ts";
import type { RefObject } from "react";

import type { TocEntry } from "../../readerUtils";
import type { EpubDisplay, ReaderDisplayProps, ReaderEngineProps } from "../../readerTypes";

/*
 * Tipos do epub-ts e dos hooks do leitor de EPUB e o teclado dentro do
 * iframe do livro. Tema e moldura ficam em epubTheme.ts; locations e
 * posição atual, em epubLocations.ts.
 */

export type EpubBook = ReturnType<typeof ePub>;
export type Rendition = ReturnType<EpubBook["renderTo"]>;

/*
 * O tipo `Location` do @likecoin/epub-ts aponta para um `types.d.ts`
 * que não é publicado no pacote; por isso definimos só o que usamos.
 */
type EpubLocationPoint = {
  cfi: string;
  index: number;
  displayed: { page: number; total: number };
};

export type EpubLocation = {
  start: EpubLocationPoint;
  end: EpubLocationPoint;
  atStart?: boolean;
  atEnd?: boolean;
};

/*
 * O teclado dentro do iframe do livro não chega ao window do Reader;
 * repassamos a tecla para ele tratar setas, zoom e Esc como nos outros
 * formatos. Campos de texto do próprio livro ficam com a tecla.
 */
export function forwardKeyToReader(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null;

  if (
    target &&
    (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
      target.isContentEditable)
  ) {
    return;
  }

  window.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: event.key,
      code: event.code,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      altKey: event.altKey,
      shiftKey: event.shiftKey,
    }),
  );
}

/// Peças compartilhadas pelos hooks do EpubReader

/* Livro aberto: o epub-ts e o sumário. */
export type LoadedBook = { book: EpubBook; tocEntries: TocEntry[] };

/* Falha ao baixar (rede) ou ao abrir (arquivo inválido). */
export type EpubErrorKind = "download" | "file";

/* Largura da área do livro e espaço entre as colunas (computeEpubFrame). */
export type EpubFrame = { width: number; gap: number };

/* O que já está aplicado na rendition, para só refazer o que mudou. */
export type AppliedDisplay = { zoom: number; frame: EpubFrame; typography: string };

/*
 * Callbacks do Reader e do próprio EpubReader, guardados em ref: o
 * Reader pode recriá-los a cada render sem recarregar o livro.
 */
export type EpubCallbacks = Pick<
  ReaderEngineProps,
  "onReady" | "onPageChange" | "onProgressChange" | "onContentsChange" | "onTurnPage"
> & {
  onShown: () => void;
  onError: (kind: EpubErrorKind) => void;
  /* Área que rola no modo Rolagem (a barra do app vai nela); null nas Páginas. */
  onScroller: (element: HTMLElement | null) => void;
};

/* O que o EPUB usa das configurações visuais do Reader. */
export type EpubDisplayValues = Pick<ReaderDisplayProps, "zoom" | "theme" | "epub">;

/* Refs que o EpubReader cria e os hooks dividem. */
export type EpubRefs = {
  /* Área que o leitor dá ao livro; o viewer fica centralizado nela. */
  areaRef: RefObject<HTMLDivElement | null>;
  viewerRef: RefObject<HTMLDivElement | null>;
  renditionRef: RefObject<Rendition | null>;
  appliedRef: RefObject<AppliedDisplay | null>;
  /* Última posição mostrada: ao refazer a rendition ou a paginação, volta para ela. */
  lastCfiRef: RefObject<string | null>;
  /* Valores atuais, para quem roda fora do render (rendition, observer). */
  displayRef: RefObject<EpubDisplayValues>;
  callbacksRef: RefObject<EpubCallbacks>;
};

/* O que muda o tamanho do texto na página (e por isso a paginação). */
export function typographyKey(epub: EpubDisplay) {
  return [epub.epubFont, epub.epubLineHeight, epub.epubAlign, epub.epubMargins, epub.epubSpread].join(
    "|",
  );
}

/* Modo de páginas lado a lado do epub-ts. */
export function spreadMode(epub: EpubDisplay) {
  return epub.epubSpread === "single" ? "none" : "auto";
}
