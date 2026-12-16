import type { ReaderPreferences } from "./reader";

/*
 * Layout das páginas no PDF e nos quadrinhos em CBZ (cada formato guarda
 * o seu: comic* e pdf*; ver readPageLayout). O que cada valor vira na tela
 * fica no ComicReader/PdfReader; rótulos, em components/reader/pageOptions.ts.
 * Webtoon usa o do CBZ, com a leitura dele (formato WEBTOON).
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

/* WEBTOON: divide ajuste, páginas e sentido com o CBZ; a leitura é a dele (rolagem por padrão). */
export type PageLayoutFormat = "CBZ" | "PDF" | "WEBTOON";

/*
 * Leitura em rolagem de imagens (WebtoonReader: webtoon e quadrinhos em
 * CBZ com "Rolagem"): largura da tira (estreita, feita para celular, ou a
 * tela toda), espaço entre as páginas e a velocidade da rolagem automática
 * (o play/pausa fica no leitor e não é salvo).
 */
export const STRIP_WIDTH_VALUES = ["strip", "full"] as const;
export const STRIP_GAP_VALUES = ["none", "small", "large"] as const;
export const AUTO_SCROLL_VALUES = ["slow", "medium", "fast"] as const;

export type StripWidth = (typeof STRIP_WIDTH_VALUES)[number];
export type StripGap = (typeof STRIP_GAP_VALUES)[number];
export type AutoScrollSpeed = (typeof AUTO_SCROLL_VALUES)[number];

/* Campos de cada formato em ReaderPreferences. */
const PAGE_LAYOUT_FIELDS = {
  CBZ: { fit: "comicFit", spread: "comicSpread", flow: "comicFlow", direction: "comicDirection" },
  PDF: { fit: "pdfFit", spread: "pdfSpread", flow: "pdfFlow", direction: "pdfDirection" },
  WEBTOON: { fit: "comicFit", spread: "comicSpread", flow: "webtoonFlow", direction: "comicDirection" },
} as const satisfies Record<PageLayoutFormat, Record<keyof PageLayout, keyof ReaderPreferences>>;

/* O layout das páginas de um formato (PDF, CBZ ou webtoon). */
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
