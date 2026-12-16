import {
  clampEpubTextSize,
  EPUB_ALIGN_VALUES,
  EPUB_FLOW_VALUES,
  EPUB_FONT_VALUES,
  EPUB_LINE_HEIGHT_VALUES,
  EPUB_MARGIN_VALUES,
  EPUB_SPREAD_VALUES,
  type EpubAlign,
  type EpubFlow,
  type EpubFont,
  type EpubLineHeight,
  type EpubMargins,
  type EpubSpread,
} from "./epub";
import {
  AUTO_SCROLL_VALUES,
  PAGE_DIRECTION_VALUES,
  PAGE_FIT_VALUES,
  PAGE_FLOW_VALUES,
  PAGE_SPREAD_VALUES,
  STRIP_GAP_VALUES,
  STRIP_WIDTH_VALUES,
  type AutoScrollSpeed,
  type PageDirection,
  type PageFit,
  type PageFlow,
  type PageSpread,
  type StripGap,
  type StripWidth,
} from "./pageLayout";
import { asObject, pickOption } from "./parse";

/*
 * Preferências do leitor (User.preferences.reader): tema, texto e página
 * do EPUB (epub.ts), layout das páginas do PDF, CBZ e webtoon e rolagem
 * de imagens (pageLayout.ts) e o que mostrar no rodapé.
 */

export const READER_THEME_VALUES = ["night", "sepia", "light"] as const;

export type ReaderThemeValue = (typeof READER_THEME_VALUES)[number];

export type ReaderPreferences = {
  theme: ReaderThemeValue;
  epubTextSize: number;
  epubFont: EpubFont;
  epubLineHeight: EpubLineHeight;
  epubMargins: EpubMargins;
  epubAlign: EpubAlign;
  epubSpread: EpubSpread;
  epubFlow: EpubFlow;
  comicFit: PageFit;
  comicSpread: PageSpread;
  comicFlow: PageFlow;
  comicDirection: PageDirection;
  pdfFit: PageFit;
  pdfSpread: PageSpread;
  pdfFlow: PageFlow;
  pdfDirection: PageDirection;
  webtoonFlow: PageFlow;
  stripWidth: StripWidth;
  stripGap: StripGap;
  autoScrollSpeed: AutoScrollSpeed;
  /* Hora no rodapé. */
  showClock: boolean;
  /* Botão de cronômetro e timer no rodapé. */
  showSession: boolean;
  /* Sequência de leitura no rodapé. */
  showStreak: boolean;
};

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  theme: "night",
  epubTextSize: 1,
  epubFont: "original",
  epubLineHeight: "normal",
  epubMargins: "normal",
  epubAlign: "justify",
  epubSpread: "auto",
  epubFlow: "paginated",
  comicFit: "page",
  comicSpread: "single",
  comicFlow: "paginated",
  comicDirection: "auto",
  pdfFit: "page",
  pdfSpread: "single",
  pdfFlow: "paginated",
  pdfDirection: "auto",
  webtoonFlow: "scrolled",
  stripWidth: "strip",
  stripGap: "none",
  autoScrollSpeed: "medium",
  showClock: true,
  showSession: true,
  showStreak: true,
};

export function isReaderTheme(value: unknown): value is ReaderThemeValue {
  return READER_THEME_VALUES.includes(value as ReaderThemeValue);
}

/* Preferências do leitor; campo inválido vira o padrão. Sem objeto: null. */
export function parseReaderPreferences(value: unknown): ReaderPreferences | null {
  const object = asObject(value);

  if (!object) return null;

  const flag = (key: keyof ReaderPreferences) =>
    typeof object[key] === "boolean"
      ? (object[key] as boolean)
      : (DEFAULT_READER_PREFERENCES[key] as boolean);

  return {
    theme: isReaderTheme(object.theme) ? object.theme : DEFAULT_READER_PREFERENCES.theme,
    epubTextSize: clampEpubTextSize(object.epubTextSize),
    epubFont: pickOption(EPUB_FONT_VALUES, object.epubFont, DEFAULT_READER_PREFERENCES.epubFont),
    epubLineHeight: pickOption(
      EPUB_LINE_HEIGHT_VALUES,
      object.epubLineHeight,
      DEFAULT_READER_PREFERENCES.epubLineHeight,
    ),
    epubMargins: pickOption(EPUB_MARGIN_VALUES, object.epubMargins, DEFAULT_READER_PREFERENCES.epubMargins),
    epubAlign: pickOption(EPUB_ALIGN_VALUES, object.epubAlign, DEFAULT_READER_PREFERENCES.epubAlign),
    epubSpread: pickOption(EPUB_SPREAD_VALUES, object.epubSpread, DEFAULT_READER_PREFERENCES.epubSpread),
    epubFlow: pickOption(EPUB_FLOW_VALUES, object.epubFlow, DEFAULT_READER_PREFERENCES.epubFlow),
    comicFit: pickOption(PAGE_FIT_VALUES, object.comicFit, DEFAULT_READER_PREFERENCES.comicFit),
    comicSpread: pickOption(PAGE_SPREAD_VALUES, object.comicSpread, DEFAULT_READER_PREFERENCES.comicSpread),
    comicFlow: pickOption(PAGE_FLOW_VALUES, object.comicFlow, DEFAULT_READER_PREFERENCES.comicFlow),
    comicDirection: pickOption(
      PAGE_DIRECTION_VALUES,
      object.comicDirection,
      DEFAULT_READER_PREFERENCES.comicDirection,
    ),
    pdfFit: pickOption(PAGE_FIT_VALUES, object.pdfFit, DEFAULT_READER_PREFERENCES.pdfFit),
    pdfSpread: pickOption(PAGE_SPREAD_VALUES, object.pdfSpread, DEFAULT_READER_PREFERENCES.pdfSpread),
    pdfFlow: pickOption(PAGE_FLOW_VALUES, object.pdfFlow, DEFAULT_READER_PREFERENCES.pdfFlow),
    pdfDirection: pickOption(PAGE_DIRECTION_VALUES, object.pdfDirection, DEFAULT_READER_PREFERENCES.pdfDirection),
    webtoonFlow: pickOption(PAGE_FLOW_VALUES, object.webtoonFlow, DEFAULT_READER_PREFERENCES.webtoonFlow),
    stripWidth: pickOption(STRIP_WIDTH_VALUES, object.stripWidth, DEFAULT_READER_PREFERENCES.stripWidth),
    stripGap: pickOption(STRIP_GAP_VALUES, object.stripGap, DEFAULT_READER_PREFERENCES.stripGap),
    autoScrollSpeed: pickOption(AUTO_SCROLL_VALUES, object.autoScrollSpeed, DEFAULT_READER_PREFERENCES.autoScrollSpeed),
    showClock: flag("showClock"),
    showSession: flag("showSession"),
    showStreak: flag("showStreak"),
  };
}
