import type { RefObject } from "react";

import type { BookColors } from "@rainbound/core/reading/epub/theme";
import type { EpubBook, EpubFrame, Rendition } from "@rainbound/core/reading/epub/types";

import type { TocEntry } from "../../readerUtils";
import type { ReaderDisplayProps, ReaderEngineProps } from "../../readerTypes";

/* Tipos dos hooks do EPUB, as cores do tema e o teclado dentro do iframe. */

/* Tipos do epub-ts e o que muda a paginação: no core, iguais aos do app. */
export { spreadMode, typographyKey, type EpubBook, type EpubFrame, type EpubLocation, type Rendition } from "@rainbound/core/reading/epub/types";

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

export type LoadedBook = { book: EpubBook; tocEntries: TocEntry[] };

export type EpubErrorKind = "download" | "file";

/* O que já está aplicado na rendition, para só refazer o que mudou. */
export type AppliedDisplay = { zoom: number; frame: EpubFrame; typography: string };

/*
 * Callbacks do Reader e do próprio EpubReader, guardados em ref: o
 * Reader pode recriá-los a cada render sem recarregar o livro.
 */
export type EpubCallbacks = Pick<
  ReaderEngineProps,
  "onReady" | "onPageChange" | "onProgressChange" | "onContentsChange" | "onTurnPage" | "onTap"
> & {
  onShown: () => void;
  onError: (kind: EpubErrorKind) => void;
  /* Área que rola no modo Rolagem (a barra do app vai nela); null nas Páginas. */
  onScroller: (element: HTMLElement | null) => void;
};

export type EpubDisplayValues = Pick<ReaderDisplayProps, "zoom" | "theme" | "epub">;

export type EpubRefs = {
  /* Área que o leitor dá ao livro; o viewer fica centralizado nela. */
  areaRef: RefObject<HTMLDivElement | null>;
  viewerRef: RefObject<HTMLDivElement | null>;
  renditionRef: RefObject<Rendition | null>;
  appliedRef: RefObject<AppliedDisplay | null>;
  /* Âncora: ao refazer a rendition ou a paginação, volta para ela. */
  lastCfiRef: RefObject<string | null>;
  /* Mudanças de tamanho em andamento: enquanto > 0, as posições do epub-ts são ignoradas. */
  relayoutRef: RefObject<number>;
  /* Valores atuais, para quem roda fora do render (rendition, observer). */
  displayRef: RefObject<EpubDisplayValues>;
  callbacksRef: RefObject<EpubCallbacks>;
};

/* Cores do tema do leitor, das variáveis de data-reader-theme no Reader. */
export function readBookColors(element: HTMLElement): BookColors {
  const styles = getComputedStyle(element);

  return {
    background: styles.getPropertyValue("--color-darkest").trim() || "#080c0d",
    text: styles.getPropertyValue("--color-contrast").trim() || "#e0e4ce",
    link: styles.getPropertyValue("--color-danger").trim() || "#d4a09a",
  };
}
