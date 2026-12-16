/* Tamanho do texto do EPUB: 1 = 18 px. */
export const EPUB_TEXT_SIZE = { min: 0.75, max: 2, step: 0.125 } as const;

const DEFAULT_EPUB_TEXT_SIZE = 1;

/*
 * Aparência do texto do EPUB (o que cada valor vira no livro fica em
 * components/reader/engines/epub/epubTheme.ts; rótulos, em epubOptions.ts).
 * "original" na fonte (Automático, o padrão): a do próprio livro, ou a
 * serifa onde ele não escolhe nenhuma.
 */
export const EPUB_FONT_VALUES = ["original", "serif", "sans"] as const;
export const EPUB_LINE_HEIGHT_VALUES = ["compact", "normal", "relaxed"] as const;
export const EPUB_MARGIN_VALUES = ["narrow", "normal", "wide"] as const;
export const EPUB_ALIGN_VALUES = ["justify", "left"] as const;
/* "auto": duas páginas lado a lado em telas largas. */
export const EPUB_SPREAD_VALUES = ["auto", "single"] as const;
export const EPUB_FLOW_VALUES = ["paginated", "scrolled"] as const;

export type EpubFont = (typeof EPUB_FONT_VALUES)[number];
export type EpubLineHeight = (typeof EPUB_LINE_HEIGHT_VALUES)[number];
export type EpubMargins = (typeof EPUB_MARGIN_VALUES)[number];
export type EpubAlign = (typeof EPUB_ALIGN_VALUES)[number];
export type EpubSpread = (typeof EPUB_SPREAD_VALUES)[number];
export type EpubFlow = (typeof EPUB_FLOW_VALUES)[number];

export function clampEpubTextSize(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_EPUB_TEXT_SIZE;
  }

  return Math.min(Math.max(value, EPUB_TEXT_SIZE.min), EPUB_TEXT_SIZE.max);
}
