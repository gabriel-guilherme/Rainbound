import type { EpubFont, EpubLineHeight, EpubMargins } from "@rainbound/core/preferences/rules";

import type { EpubDisplay, ReaderTheme } from "../../readerTypes";

/*
 * Tema e moldura do livro: cores do leitor, fonte, entrelinha,
 * alinhamento, margens e a largura da linha (EpubReader e
 * useEpubAppearance).
 */

/* Tamanho do texto em 100% de zoom. */
export const BASE_FONT_SIZE = 18;

/*
 * Largura máxima da linha (em em do texto): perto de 70 caracteres, o
 * que se lê bem. Em telas largas sobra espaço dos lados em vez de a
 * linha esticar.
 */
const MAX_LINE_EM = 34;

export const MIN_SPREAD_WIDTH = 800;

/* Também mostra cada fonte nos botões do painel (EpubDisplaySettings). */
export const FONT_STACKS: Record<Exclude<EpubFont, "original">, string> = {
  serif:
    'Charter, "Bitstream Charter", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
};

const LINE_HEIGHTS: Record<EpubLineHeight, string> = {
  compact: "1.4",
  normal: "1.6",
  relaxed: "1.9",
};

/*
 * Margens: fração da largura de cada página, com um mínimo em px (no
 * celular a fração sozinha some). O espaço entre as colunas do epub-ts
 * (`gap`) é a soma das duas margens.
 */
const MARGINS: Record<EpubMargins, { ratio: number; min: number }> = {
  narrow: { ratio: 0.05, min: 24 },
  normal: { ratio: 0.09, min: 36 },
  wide: { ratio: 0.16, min: 56 },
};

/* Parágrafo que o livro centraliza ou alinha à direita (ver markAlignedParagraphs). */
const KEEP_ALIGN_ATTRIBUTE = "data-rb-align";

/* Código fica com a fonte do livro (monoespaçada). */
const TEXT_SELECTOR = "body, body *:not(pre, pre *, code, code *, kbd, samp)";
const PARAGRAPH_SELECTOR = "body p, body li, body blockquote, body dd, body dt, body td";

/*
 * Estilos do livro. As cores vêm das variáveis do tema do leitor
 * (data-reader-theme no Reader), lidas do elemento que contém o iframe.
 *
 * O site usa `color-scheme: dark`; se o documento do livro ficar com o
 * esquema claro padrão, o navegador pinta o iframe de branco opaco. Por
 * isso o livro recebe o esquema do tema e o fundo do leitor explícito.
 *
 * Fonte, entrelinha e alinhamento passam por cima do CSS do livro
 * (!important), senão a escolha não valeria nos livros que fixam os seus.
 */
export function buildBookTheme(element: HTMLElement, theme: ReaderTheme, epub: EpubDisplay) {
  const styles = getComputedStyle(element);
  const background =
    styles.getPropertyValue("--color-darkest").trim() || "#080c0d";
  const text = styles.getPropertyValue("--color-contrast").trim() || "#e0e4ce";
  const link = styles.getPropertyValue("--color-danger").trim() || "#d4a09a";
  const margins = MARGINS[epub.epubMargins];
  const justify = epub.epubAlign === "justify";

  const rules: Record<string, Record<string, string>> = {
    html: {
      "color-scheme": theme === "night" ? "dark" : "light",
      background: `${background} !important`,
      /* Automático: só vale onde o livro não escolhe fonte. */
      "font-family": FONT_STACKS.serif,
    },
    /*
     * Muitos EPUBs fixam texto preto e fundos brancos no próprio CSS;
     * sem isso o texto some no tema noite.
     */
    "body *": {
      color: "inherit !important",
      "background-color": "transparent !important",
    },
    body: {
      "font-size": `${BASE_FONT_SIZE}px`,
      color: `${text} !important`,
      background: "none !important",
      "text-rendering": "optimizeLegibility",
      "font-kerning": "normal",
    },
    [PARAGRAPH_SELECTOR]: {
      "line-height": `${LINE_HEIGHTS[epub.epubLineHeight]} !important`,
      orphans: "2",
      widows: "2",
    },
    /* Centralizados e à direita do livro ficam como estão. */
    [`body p:not([${KEEP_ALIGN_ATTRIBUTE}])`]: {
      "text-align": `${justify ? "justify" : "left"} !important`,
      hyphens: justify ? "auto" : "manual",
      "-webkit-hyphens": justify ? "auto" : "manual",
    },
    /*
     * Mesma cor de destaque do site (--color-danger). Seletores mais
     * específicos que `body *` para não herdarem a cor do texto.
     */
    "html body a, html body a *": {
      color: `${link} !important`,
    },
  };

  if (epub.epubFont !== "original") {
    rules[TEXT_SELECTOR] = { "font-family": `${FONT_STACKS[epub.epubFont]} !important` };
  }

  /*
   * Rolagem: o epub-ts estica o corpo na largura toda; aqui ele fica numa
   * coluna centralizada (em `em`, acompanha o tamanho do texto) com as
   * margens escolhidas (em vw: a largura do iframe).
   */
  if (epub.epubFlow === "scrolled") {
    const side = `max(${margins.min / 2}px, ${(margins.ratio * 50).toFixed(1)}vw)`;

    rules.body = {
      ...rules.body,
      "max-width": `calc(${MAX_LINE_EM}em + 2 * ${side}) !important`,
      margin: "0 auto !important",
      padding: `2.5em ${side} !important`,
    };
  }

  return rules;
}

/*
 * Largura da área do livro e espaço entre as colunas no modo Páginas
 * (na Rolagem, a largura toda: a coluna fica no CSS do livro).
 *
 * `available` é a largura que o leitor tem; a área encolhe (e fica
 * centralizada) quando a linha passaria de MAX_LINE_EM.
 */
export function computeEpubFrame(available: number, zoom: number, epub: EpubDisplay) {
  const margins = MARGINS[epub.epubMargins];
  const twoPages = epub.epubSpread === "auto" && available >= MIN_SPREAD_WIDTH;
  const divisor = twoPages ? 2 : 1;
  const page = available / divisor;
  /* Par: o epub-ts divide o espaço entre os dois lados. */
  const gap = 2 * Math.floor(Math.max(margins.min, page * margins.ratio) / 2);

  if (epub.epubFlow === "scrolled") {
    return { width: Math.floor(available), gap };
  }

  const maxColumn = MAX_LINE_EM * BASE_FONT_SIZE * zoom;
  const column = Math.min(page - gap, maxColumn);

  return { width: Math.floor(divisor * (column + gap)), gap };
}

/*
 * Marca os parágrafos que o próprio livro centraliza ou alinha à direita
 * (títulos, epígrafes, assinaturas), para o alinhamento escolhido não
 * passar por cima deles. Os estilos do leitor saem por um instante para
 * ler o alinhamento original.
 */
export function markAlignedParagraphs(document: Document) {
  const inserted = Array.from(
    document.querySelectorAll<HTMLStyleElement>('style[id^="epubjs-inserted-css"]'),
  );
  const view = document.defaultView;

  if (!view) return;

  inserted.forEach((style) => {
    if (style.sheet) style.sheet.disabled = true;
  });

  try {
    document.querySelectorAll("p").forEach((paragraph) => {
      const align = view.getComputedStyle(paragraph).textAlign;

      if (/center|right|end/.test(align)) {
        paragraph.setAttribute(KEEP_ALIGN_ATTRIBUTE, "");
      }
    });
  } finally {
    inserted.forEach((style) => {
      if (style.sheet) style.sheet.disabled = false;
    });
  }
}
