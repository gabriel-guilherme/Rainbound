import type ePub from "@likecoin/epub-ts";

import type { EpubDisplay } from "../../preferences/readerOptions";

/*
 * Tipos do epub-ts usados pelo motor de EPUB (site e WebView do app) e o
 * que muda a paginação.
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

export type EpubFrame = { width: number; gap: number };

/* O que muda o tamanho do texto na página (e por isso a paginação). */
export function typographyKey(epub: EpubDisplay) {
  return [epub.epubFont, epub.epubLineHeight, epub.epubAlign, epub.epubMargins, epub.epubSpread].join("|");
}

export function spreadMode(epub: EpubDisplay) {
  return epub.epubSpread === "single" ? "none" : "auto";
}
