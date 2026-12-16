import type { ReadingStatus } from "@/generated/prisma/enums";

import { isReadingStatus } from "../books/labels";
import { parseTutorialIds, type TutorialId } from "../tutorials/rules";
import {
  isLibraryView,
  sortOptions,
  type LibraryView,
  type SortOption,
} from "../books/library";

/*
 * Preferências que seguem a conta (User.preferences, JSON): leitor,
 * estante (visualização, ordem e filtros) e o aviso de widgets novos já
 * visto. Funções puras, usadas no servidor (lib/preferences/server.ts) e no
 * navegador. Tudo que vem do banco ou do navegador passa por aqui:
 * valor inválido vira o padrão.
 *
 * Ficam no aparelho, de propósito: o zoom do PDF e do CBZ (depende da
 * tela) e a arrumação dos widgets (lib/dashboardLayout.ts).
 */

/*
 * Tema do site (Configurações → Aparência). "midnight" é um escuro em
 * azul-ardósia bem fundo; "system" segue o aparelho (claro ou o escuro padrão).
 * Vai também num cookie, que o app/layout.tsx lê para pôr o tema no
 * <html> antes da página aparecer.
 */
export const APPEARANCE_VALUES = ["dark", "midnight", "light", "system"] as const;

export type Appearance = (typeof APPEARANCE_VALUES)[number];

export const DEFAULT_APPEARANCE: Appearance = "dark";

export const THEME_COOKIE = "rainbound-theme";

export function isAppearance(value: unknown): value is Appearance {
  return APPEARANCE_VALUES.includes(value as Appearance);
}

export function parseAppearance(value: unknown): Appearance {
  return isAppearance(value) ? value : DEFAULT_APPEARANCE;
}

export const READER_THEME_VALUES = ["night", "sepia", "light"] as const;

export type ReaderThemeValue = (typeof READER_THEME_VALUES)[number];

/* Tamanho do texto do EPUB: 1 = 18 px. */
export const EPUB_TEXT_SIZE = { min: 0.75, max: 2, step: 0.125 } as const;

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

/*
 * Layout das páginas no PDF e nos quadrinhos em CBZ (cada formato guarda
 * o seu: comic* e pdf*; ver readPageLayout). O que cada valor vira na tela
 * fica no ComicReader/PdfReader; rótulos, em components/reader/pageOptions.ts.
 * Webtoon não usa: é sempre rolagem.
 * - ajuste: página inteira na tela, largura toda (rola para baixo) ou
 *   altura toda (rola para o lado);
 * - "auto" nas páginas: duas lado a lado em telas largas (capa sozinha);
 * - "auto" no sentido: pelo tipo (mangá da direita para a esquerda).
 */
export const PAGE_FIT_VALUES = ["page", "width", "height"] as const;
export const PAGE_SPREAD_VALUES = ["single", "auto"] as const;
export const PAGE_FLOW_VALUES = ["paginated", "scrolled"] as const;
export const PAGE_DIRECTION_VALUES = ["auto", "ltr", "rtl"] as const;

export type PageFit = (typeof PAGE_FIT_VALUES)[number];
export type PageSpread = (typeof PAGE_SPREAD_VALUES)[number];
export type PageFlow = (typeof PAGE_FLOW_VALUES)[number];
export type PageDirection = (typeof PAGE_DIRECTION_VALUES)[number];

export type PageLayout = {
  fit: PageFit;
  spread: PageSpread;
  flow: PageFlow;
  direction: PageDirection;
};

export type PageLayoutFormat = "CBZ" | "PDF";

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
  /* Hora no rodapé. */
  showClock: boolean;
  /* Botão de cronômetro e timer no rodapé. */
  showSession: boolean;
  /* Sequência de leitura no rodapé. */
  showStreak: boolean;
};

/*
 * Arrumação das prateleiras na estante: a ordem e as minimizadas (só o
 * cabeçalho), com as de tipo e as da pessoa juntas. Chaves: "type:MANGA",
 * "shelf:12". O que não está em `order` (ex.: prateleira nova) vem depois,
 * na ordem padrão.
 */
export type ShelfLayout = {
  order: string[];
  collapsed: string[];
};

export type LibraryPreferences = {
  view: LibraryView;
  sort: SortOption;
  shelves: boolean;
  shelfLayout: ShelfLayout;
  /* "Sem séries": esconde os volumes de série (vale sem ?series= na URL). */
  hideSeries: boolean;
  /* Filtro de status (vale sem ?status= na URL); null: todos. */
  status: ReadingStatus | null;
};

export type UserPreferences = {
  appearance: Appearance;
  /* null: nunca salvou (o leitor usa o que estiver no navegador). */
  reader: ReaderPreferences | null;
  library: LibraryPreferences;
  /* Aviso de widgets novos já dispensado (o `id` de WIDGET_NEWS, lib/widgetNews.ts). */
  seenWidgetNews: string | null;
  /* Tutoriais já vistos (concluídos ou pulados): não abrem de novo. */
  seenTutorials: TutorialId[];
  /* Aviso dos tutoriais (o primeiro, ao entrar) já respondido. */
  tutorialIntroSeen: boolean;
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
  showClock: true,
  showSession: true,
  showStreak: true,
};

export const DEFAULT_LIBRARY_PREFERENCES: LibraryPreferences = {
  view: "spines",
  sort: "added_desc",
  shelves: true,
  shelfLayout: { order: [], collapsed: [] },
  hideSeries: false,
  status: null,
};

const SHELF_KEY_PATTERN = /^(type:(BOOK|COMIC|MANGA)|shelf:[1-9]\d{0,9})$/;
const MAX_SHELF_KEYS = 300;

function parseShelfKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const keys = value.filter(
    (key): key is string => typeof key === "string" && SHELF_KEY_PATTERN.test(key),
  );

  return [...new Set(keys)].slice(0, MAX_SHELF_KEYS);
}

export function parseShelfLayout(value: unknown): ShelfLayout | null {
  const object = asObject(value);

  if (!object) return null;

  return { order: parseShelfKeys(object.order), collapsed: parseShelfKeys(object.collapsed) };
}

export function isReaderTheme(value: unknown): value is ReaderThemeValue {
  return READER_THEME_VALUES.includes(value as ReaderThemeValue);
}

export function isSortOption(value: unknown): value is SortOption {
  return sortOptions.some((option) => option.value === value);
}

export function clampEpubTextSize(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_READER_PREFERENCES.epubTextSize;
  }

  return Math.min(Math.max(value, EPUB_TEXT_SIZE.min), EPUB_TEXT_SIZE.max);
}

/* Valor de uma lista fixa; fora dela, o padrão. */
function pickOption<T extends string>(values: readonly T[], value: unknown, fallback: T): T {
  return values.includes(value as T) ? (value as T) : fallback;
}

function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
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
    showClock: flag("showClock"),
    showSession: flag("showSession"),
    showStreak: flag("showStreak"),
  };
}

const PAGE_LAYOUT_FIELDS = {
  CBZ: { fit: "comicFit", spread: "comicSpread", flow: "comicFlow", direction: "comicDirection" },
  PDF: { fit: "pdfFit", spread: "pdfSpread", flow: "pdfFlow", direction: "pdfDirection" },
} as const satisfies Record<PageLayoutFormat, Record<keyof PageLayout, keyof ReaderPreferences>>;

/* O layout das páginas de um formato (PDF ou CBZ). */
export function readPageLayout(preferences: ReaderPreferences, format: PageLayoutFormat): PageLayout {
  const fields = PAGE_LAYOUT_FIELDS[format];

  return {
    fit: preferences[fields.fit],
    spread: preferences[fields.spread],
    flow: preferences[fields.flow],
    direction: preferences[fields.direction],
  };
}

/* Mudança no layout de um formato, nos campos dele, para gravar. */
export function pageLayoutPatch(
  format: PageLayoutFormat,
  next: Partial<PageLayout>,
): Partial<ReaderPreferences> {
  const fields = PAGE_LAYOUT_FIELDS[format];
  const patch: Partial<Record<keyof ReaderPreferences, unknown>> = {};

  for (const key of Object.keys(next) as (keyof PageLayout)[]) {
    patch[fields[key]] = next[key];
  }

  return patch as Partial<ReaderPreferences>;
}

/* Só os campos válidos da estante (para mudar um de cada vez). */
export function parseLibraryPatch(value: unknown): Partial<LibraryPreferences> {
  const object = asObject(value) ?? {};
  const patch: Partial<LibraryPreferences> = {};

  if (isLibraryView(object.view)) patch.view = object.view;
  if (isSortOption(object.sort)) patch.sort = object.sort;
  if (typeof object.shelves === "boolean") patch.shelves = object.shelves;
  if (typeof object.hideSeries === "boolean") patch.hideSeries = object.hideSeries;
  if (object.status === null || isReadingStatus(object.status)) patch.status = object.status;

  const shelfLayout = parseShelfLayout(object.shelfLayout);

  if (shelfLayout) patch.shelfLayout = shelfLayout;

  return patch;
}

/* O que está no banco, como as telas usam. */
export function parseUserPreferences(value: unknown): UserPreferences {
  const object = asObject(value) ?? {};

  return {
    appearance: parseAppearance(object.appearance),
    reader: parseReaderPreferences(object.reader),
    library: { ...DEFAULT_LIBRARY_PREFERENCES, ...parseLibraryPatch(object.library) },
    seenWidgetNews: typeof object.seenWidgetNews === "string" ? object.seenWidgetNews.slice(0, 40) : null,
    seenTutorials: parseTutorialIds(object.seenTutorials),
    tutorialIntroSeen: object.tutorialIntroSeen === true,
  };
}
