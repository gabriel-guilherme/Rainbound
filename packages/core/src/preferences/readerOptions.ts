import { FileFormat } from "../common/enums";

import { EPUB_TEXT_SIZE, type EpubAlign, type EpubFlow, type EpubFont, type EpubLineHeight, type EpubMargins, type EpubSpread } from "./epub";
import type { AutoScrollSpeed, PageDirection, PageFit, PageFlow, PageLayout, PageSpread, StripGap, StripWidth } from "./pageLayout";
import type { ReaderPreferences, ReaderThemeValue } from "./reader";

/*
 * Rótulos das opções do leitor (painel do leitor e Configurações → Leitor),
 * iguais no site e no app, e os limites do zoom de cada formato.
 */

type Option<T extends string> = { value: T; label: string };

/* Aparência do texto do EPUB e rolagem de imagens, como o leitor recebe. */
export type EpubDisplay = Pick<ReaderPreferences, "epubFont" | "epubLineHeight" | "epubMargins" | "epubAlign" | "epubSpread" | "epubFlow">;
export type StripDisplay = Pick<ReaderPreferences, "stripWidth" | "stripGap" | "autoScrollSpeed">;

export const READER_THEMES: { value: ReaderThemeValue; label: string }[] = [
  { value: "night", label: "Noite" },
  { value: "sepia", label: "Sépia" },
  { value: "light", label: "Claro" },
];

export type ZoomLimits = { min: number; max: number; step: number; label: string };

/*
 * PDF/CBZ: 100% é a página ajustada à tela.
 * EPUB: 100% é o tamanho padrão do texto (18 px).
 */
const ZOOM_LIMITS: Partial<Record<FileFormat, ZoomLimits>> = {
  PDF: { min: 0.5, max: 3, step: 0.25, label: "Zoom" },
  CBZ: { min: 1, max: 3, step: 0.25, label: "Zoom" },
  EPUB: { ...EPUB_TEXT_SIZE, label: "Tamanho do texto" },
};

const DEFAULT_LIMITS: ZoomLimits = { min: 1, max: 1, step: 0, label: "Zoom" };

export function getZoomLimits(format: FileFormat) {
  return ZOOM_LIMITS[format] ?? DEFAULT_LIMITS;
}

/// Páginas (PDF e CBZ)
/* Rótulos do layout das páginas (PDF e CBZ): painel e Configurações → Leitor. */

export type PageOptionGroup = {
  [K in keyof PageLayout]: {
    key: K;
    label: string;
    options: readonly Option<PageLayout[K]>[];
  };
}[keyof PageLayout];

const FIT_OPTIONS: readonly Option<PageFit>[] = [
  { value: "page", label: "Página inteira" },
  { value: "width", label: "Largura" },
  { value: "height", label: "Altura" },
];

const SPREAD_OPTIONS: readonly Option<PageSpread>[] = [
  { value: "single", label: "Uma" },
  { value: "auto", label: "Duas se couber" },
];

const FLOW_OPTIONS: readonly Option<PageFlow>[] = [
  { value: "paginated", label: "Páginas" },
  { value: "scrolled", label: "Rolagem" },
];

const DIRECTION_OPTIONS: readonly Option<PageDirection>[] = [
  { value: "auto", label: "Automático" },
  { value: "ltr", label: "Esquerda → direita" },
  { value: "rtl", label: "Direita → esquerda" },
];

export const PAGE_GROUPS: PageOptionGroup[] = [
  { key: "fit", label: "Ajuste", options: FIT_OPTIONS },
  { key: "spread", label: "Páginas na tela", options: SPREAD_OPTIONS },
  { key: "flow", label: "Leitura", options: FLOW_OPTIONS },
  { key: "direction", label: "Sentido", options: DIRECTION_OPTIONS },
];

export function pageOptionLabel(key: keyof PageLayout, value: string) {
  const group = PAGE_GROUPS.find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

export function pageGroupLabel(key: keyof PageLayout) {
  return PAGE_GROUPS.find((item) => item.key === key)?.label ?? key;
}

/*
 * Na rolagem as páginas ficam uma embaixo da outra: ajuste, páginas lado
 * a lado e sentido não se aplicam.
 */
export function isPageGroupDisabled(key: keyof PageLayout, value: PageLayout) {
  return value.flow === "scrolled" && key !== "flow";
}
///

/// EPUB
/* Rótulos das opções do EPUB: painel e Configurações → Leitor. */

export type EpubOptionGroup = {
  [K in keyof EpubDisplay]: {
    key: K;
    label: string;
    options: readonly Option<EpubDisplay[K]>[];
  };
}[keyof EpubDisplay];

const FONT_OPTIONS: readonly Option<EpubFont>[] = [
  { value: "original", label: "Automático" },
  { value: "serif", label: "Serifa" },
  { value: "sans", label: "Sem serifa" },
];

const LINE_HEIGHT_OPTIONS: readonly Option<EpubLineHeight>[] = [
  { value: "compact", label: "Justo" },
  { value: "normal", label: "Normal" },
  { value: "relaxed", label: "Amplo" },
];

const MARGIN_OPTIONS: readonly Option<EpubMargins>[] = [
  { value: "narrow", label: "Estreitas" },
  { value: "normal", label: "Normais" },
  { value: "wide", label: "Largas" },
];

const ALIGN_OPTIONS: readonly Option<EpubAlign>[] = [
  { value: "justify", label: "Justificado" },
  { value: "left", label: "À esquerda" },
];

const EPUB_SPREAD_OPTIONS: readonly Option<EpubSpread>[] = [
  { value: "auto", label: "Duas se couber" },
  { value: "single", label: "Sempre uma" },
];

const EPUB_FLOW_OPTIONS: readonly Option<EpubFlow>[] = [
  { value: "paginated", label: "Páginas" },
  { value: "scrolled", label: "Rolagem" },
];

export const EPUB_TEXT_GROUPS: EpubOptionGroup[] = [
  { key: "epubFont", label: "Fonte", options: FONT_OPTIONS },
  { key: "epubLineHeight", label: "Entrelinha", options: LINE_HEIGHT_OPTIONS },
  { key: "epubAlign", label: "Alinhamento", options: ALIGN_OPTIONS },
];

export const EPUB_PAGE_GROUPS: EpubOptionGroup[] = [
  { key: "epubMargins", label: "Margens", options: MARGIN_OPTIONS },
  { key: "epubFlow", label: "Leitura", options: EPUB_FLOW_OPTIONS },
  { key: "epubSpread", label: "Páginas na tela", options: EPUB_SPREAD_OPTIONS },
];
///

/// Rolagem de imagens
/* Rótulos da rolagem de imagens: painel e Configurações → Leitor. */

export type StripOptionGroup = {
  [K in keyof StripDisplay]: {
    key: K;
    label: string;
    options: readonly Option<StripDisplay[K]>[];
  };
}[keyof StripDisplay];

const WIDTH_OPTIONS: readonly Option<StripWidth>[] = [
  { value: "strip", label: "Tira" },
  { value: "full", label: "Tela toda" },
];

const GAP_OPTIONS: readonly Option<StripGap>[] = [
  { value: "none", label: "Nenhum" },
  { value: "small", label: "Pequeno" },
  { value: "large", label: "Grande" },
];

const SPEED_OPTIONS: readonly Option<AutoScrollSpeed>[] = [
  { value: "slow", label: "Lenta" },
  { value: "medium", label: "Média" },
  { value: "fast", label: "Rápida" },
];

export const STRIP_GROUPS: StripOptionGroup[] = [
  { key: "stripWidth", label: "Largura", options: WIDTH_OPTIONS },
  { key: "stripGap", label: "Espaço entre páginas", options: GAP_OPTIONS },
  { key: "autoScrollSpeed", label: "Rolagem automática", options: SPEED_OPTIONS },
];

export function stripOptionLabel(key: keyof StripDisplay, value: string) {
  const group = STRIP_GROUPS.find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

export function stripGroupLabel(key: keyof StripDisplay) {
  return STRIP_GROUPS.find((item) => item.key === key)?.label ?? key;
}

export const STRIP_GAP_PX: Record<StripGap, number> = { none: 0, small: 8, large: 24 };

/* Velocidade da rolagem automática, em pixels por segundo. */
export const AUTO_SCROLL_PX_PER_SECOND: Record<AutoScrollSpeed, number> = { slow: 40, medium: 80, fast: 160 };
///
