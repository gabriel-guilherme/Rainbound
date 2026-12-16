import type {
  EpubAlign,
  EpubFlow,
  EpubFont,
  EpubLineHeight,
  EpubMargins,
  EpubSpread,
} from "@/lib/preferences/rules";

import type { EpubDisplay } from "./readerTypes";

/*
 * Rótulos das opções do texto do EPUB, usados no painel do leitor
 * (SettingsPanel) e em Configurações → Leitor. O efeito de cada uma no
 * livro fica em engines/epub/epubTheme.ts.
 */

type Option<T extends string> = { value: T; label: string };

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

const SPREAD_OPTIONS: readonly Option<EpubSpread>[] = [
  { value: "auto", label: "Duas se couber" },
  { value: "single", label: "Sempre uma" },
];

const FLOW_OPTIONS: readonly Option<EpubFlow>[] = [
  { value: "paginated", label: "Páginas" },
  { value: "scrolled", label: "Rolagem" },
];

/* Texto: como as letras aparecem. */
export const EPUB_TEXT_GROUPS: EpubOptionGroup[] = [
  { key: "epubFont", label: "Fonte", options: FONT_OPTIONS },
  { key: "epubLineHeight", label: "Entrelinha", options: LINE_HEIGHT_OPTIONS },
  { key: "epubAlign", label: "Alinhamento", options: ALIGN_OPTIONS },
];

/* Página: margens e como o livro se divide na tela. */
export const EPUB_PAGE_GROUPS: EpubOptionGroup[] = [
  { key: "epubMargins", label: "Margens", options: MARGIN_OPTIONS },
  { key: "epubFlow", label: "Leitura", options: FLOW_OPTIONS },
  { key: "epubSpread", label: "Páginas na tela", options: SPREAD_OPTIONS },
];
