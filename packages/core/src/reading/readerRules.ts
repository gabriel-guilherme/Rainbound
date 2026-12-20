import { ContentType, FileFormat } from "../common/enums";
import type { PageDirection } from "../preferences/rules";

import type { ReaderProgress } from "./readerData";

/*
 * Regras do leitor que o site e o app seguem iguais: sentido da leitura,
 * porcentagem, locators das páginas, duplas de páginas, quando o progresso
 * automático salva e o capítulo atual do EPUB. Com as mesmas regras, o
 * progresso salvo num aparelho abre no mesmo lugar no outro.
 */

/*
 * Sentido da leitura. "rtl" (mangá): o início fica à direita, então a
 * seta, a tecla e o arraste para a esquerda avançam.
 */
export type ReadingDirection = "ltr" | "rtl";

/* Onde o leitor está, para o cabeçalho, as setas e o rodapé. */
export type PageInfo = {
  currentPage: number;
  totalPages: number;
  progress: number;
  /* Primeira / última página: o leitor desabilita as setas. */
  atStart: boolean;
  atEnd: boolean;
  chapterTitle: string;
  /* EPUB: href da entrada do sumário atual (marca o item no Sumário). */
  chapterHref?: string;
};

/* Item do sumário do EPUB. */
export type Chapter = {
  title: string;
  href: string;
  /* Profundidade no sumário (0 = primeiro nível). */
  level: number;
};

/*
 * Mangá em PDF/CBZ lê da direita para a esquerda, salvo quando a pessoa
 * escolhe o sentido (Configurações do leitor; "auto" segue o tipo). O EPUB
 * fica de fora: o próprio arquivo declara o sentido
 * (page-progression-direction).
 */
export function getReadingDirection(type: ContentType, format: FileFormat, chosen: PageDirection = "auto"): ReadingDirection {
  const isPaged = format === FileFormat.PDF || format === FileFormat.CBZ;

  if (isPaged && chosen !== "auto") return chosen;

  return type === ContentType.MANGA && isPaged ? "rtl" : "ltr";
}

/*
 * Porcentagem lida com a página atual (1-based) contada como lida:
 * a última página dá 100% em todos os formatos.
 */
export function calculateProgress(currentPage: number, totalPages: number) {
  if (totalPages <= 0) return 0;

  return Math.round((Math.min(Math.max(currentPage, 0), totalPages) / totalPages) * 100);
}

/*
 * Mesma regra do servidor (saveReadingProgress): o salvamento automático só
 * avança, a não ser que o total de posições tenha mudado (arquivo trocado).
 */
export function isProgressAhead(next: ReaderProgress, saved: ReaderProgress | null) {
  return !saved || saved.totalPositions !== next.totalPositions || next.currentPosition > saved.currentPosition;
}

/* Largura de cada borda que vira a página no toque (o meio mostra ou esconde os controles). */
const TAP_EDGE = 0.3;

/*
 * Para onde leva um toque na página (app: CBZ, EPUB e PDF): as bordas viram
 * (na leitura da direita para a esquerda, a esquerda avança), o meio é "tap".
 */
export function pageTapZone(x: number, width: number, direction: ReadingDirection): "previous" | "next" | "tap" {
  if (width <= 0) return "tap";

  const position = x / width;
  const side = position < TAP_EDGE ? "left" : position > 1 - TAP_EDGE ? "right" : null;

  if (!side) return "tap";

  return (side === "right") === (direction === "ltr") ? "next" : "previous";
}

/// PDF / CBZ
/* Locators de motores paginados: "<prefixo>:<página>" (1-based). */
export const PDF_LOCATOR_PREFIX = "pdf-page";
export const COMIC_LOCATOR_PREFIX = "cbz-page";

function getPageFromLocator(locator: string | null | undefined, prefix: string) {
  if (!locator) return 1;

  const match = new RegExp(`^${prefix}:(\\d+)$`).exec(locator.trim());
  const page = match ? Number(match[1]) : 1;

  return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function getPdfPage(locator: string | null | undefined) {
  return getPageFromLocator(locator, PDF_LOCATOR_PREFIX);
}

export function getComicPage(locator: string | null | undefined) {
  return getPageFromLocator(locator, COMIC_LOCATOR_PREFIX);
}

/* "Duas se couber": a partir desta largura (px), com a área deitada. */
export const SPREAD_MIN_WIDTH = 800;

/*
 * Primeira página da dupla que contém `page`. Com duas páginas, a capa
 * fica sozinha e depois vêm os pares (2-3, 4-5...), como no livro aberto.
 */
export function spreadStart(page: number, twoPages: boolean) {
  if (!twoPages || page <= 1) return page;

  return page % 2 === 0 ? page : page - 1;
}

export function spreadEnd(start: number, twoPages: boolean, totalPages: number) {
  return twoPages && start > 1 ? Math.min(start + 1, totalPages) : start;
}

/* Primeira página da próxima dupla (ou da anterior), dentro do livro. */
export function nextSpreadPage(page: number, twoPages: boolean, totalPages: number) {
  return Math.min(spreadEnd(spreadStart(page, twoPages), twoPages, totalPages) + 1, totalPages);
}

export function previousSpreadPage(page: number, twoPages: boolean) {
  return Math.max(spreadStart(spreadStart(page, twoPages) - 1, twoPages), 1);
}

/*
 * Posição de uma dupla para o leitor: a primeira página da dupla, com o
 * progresso contado até a última.
 */
export function pagedPosition(start: number, end: number, totalPages: number, prefix: string): { pageInfo: PageInfo; progress: ReaderProgress } {
  const percentage = calculateProgress(end, totalPages);

  return {
    pageInfo: {
      currentPage: start,
      totalPages,
      progress: percentage,
      atStart: start <= 1,
      atEnd: end >= totalPages,
      chapterTitle: "",
    },
    progress: {
      currentPosition: start - 1,
      totalPositions: totalPages,
      percentage,
      locator: `${prefix}:${start}`,
    },
  };
}
///

/// Rolagens (webtoon, CBZ e PDF em rolagem)
/* A página atual é a que passa por esta altura da tela (fração de cima para baixo). */
export const SCROLL_READING_LINE = 0.3;
/* "Próxima"/"anterior" (setas, toques): quanto da tela rola de uma vez. */
export const SCROLL_STEP = 0.85;

/* Posição numa rolagem: no fim da rolagem, a última página (100%). */
export function scrolledPosition(page: number, totalPages: number, atTop: boolean, atBottom: boolean, prefix: string): { pageInfo: PageInfo; progress: ReaderProgress } {
  const current = atBottom ? totalPages : page;
  const percentage = calculateProgress(current, totalPages);

  return {
    pageInfo: { currentPage: current, totalPages, progress: percentage, atStart: atTop, atEnd: atBottom, chapterTitle: "" },
    progress: { currentPosition: current - 1, totalPositions: totalPages, percentage, locator: `${prefix}:${current}` },
  };
}
///

/// EPUB
/* Tamanho (em caracteres) de cada "posição" do EPUB usada no progresso. */
export const EPUB_LOCATION_CHARS = 1024;

export function isValidEpubLocator(locator: string | null | undefined) {
  return Boolean(locator?.startsWith("epubcfi("));
}

/* Entrada do sumário já ligada à seção da spine onde começa. */
export type TocEntry = {
  title: string;
  href: string;
  /* Profundidade no sumário (0 = primeiro nível). */
  level: number;
  /* Índice da seção na spine; -1 se não foi encontrada. */
  spineIndex: number;
  /* Âncora dentro da seção (vários capítulos num arquivo só). */
  fragment: string;
};

/*
 * Capítulo atual: a última entrada do sumário que começa até a seção
 * atual. Seções sem entrada própria (capítulo dividido em vários
 * arquivos) ficam com o capítulo anterior; na mesma seção, entradas
 * com âncora só contam se a âncora já apareceu (`hasReached`).
 * Antes do primeiro capítulo (capa, créditos) não há capítulo.
 */
export function findCurrentChapter(entries: TocEntry[], sectionIndex: number, hasReached: (fragment: string) => boolean) {
  let current: TocEntry | null = null;

  for (const entry of entries) {
    if (entry.spineIndex < 0 || entry.spineIndex > sectionIndex) continue;
    if (entry.spineIndex === sectionIndex && entry.fragment && !hasReached(entry.fragment)) continue;

    /* Mesma seção: a entrada mais interna/posterior do sumário vence. */
    if (!current || entry.spineIndex >= current.spineIndex) current = entry;
  }

  return current;
}
/*
 * O livro do epub-ts, só com o que as funções abaixo leem (o core não
 * depende do epub-ts; o livro de verdade encaixa neste formato).
 */
export type EpubBookLike = {
  spine: { get(target: string): unknown };
  navigation: { toc: unknown };
  locations: { locationFromCfi(cfi: string): unknown };
};

/* Item do sumário como o epub-ts entrega (o tipo não é publicado). */
type NavItem = { href?: string; label?: string; subitems?: NavItem[] };

/* Seção da spine (o tipo também não é publicado). */
type SpineSection = { index: number; href: string };

function cleanPath(href: string) {
  let path = href.split("#")[0];

  try {
    path = decodeURIComponent(path);
  } catch {
    /* href com % solto: usa como está. */
  }

  return path.replace(/^(\.\.?\/)+/, "");
}

/*
 * O href do sumário é relativo ao arquivo do sumário, e o da spine ao
 * OPF; em muitos livros os dois coincidem. Quando não, compara pelo
 * fim do caminho.
 */
function findSpineIndex(book: EpubBookLike, href: string) {
  try {
    const section = book.spine.get(href) as SpineSection | null;

    if (section) return section.index;
  } catch {
    /* Segue para a comparação pelo caminho. */
  }

  const path = cleanPath(href);

  if (!path) return -1;

  const items = (book.spine as unknown as { spineItems?: SpineSection[] })
    .spineItems ?? [];

  const match = items.find((item) => {
    const itemPath = cleanPath(item.href);

    return (
      itemPath === path ||
      itemPath.endsWith(`/${path}`) ||
      path.endsWith(`/${itemPath}`)
    );
  });

  return match ? match.index : -1;
}

/*
 * Sumário inteiro (com subitens: partes → capítulos), na ordem do livro.
 */
export function buildTocEntries(book: EpubBookLike): TocEntry[] {
  const entries: TocEntry[] = [];

  const visit = (items: NavItem[] | undefined, level: number) => {
    for (const item of items ?? []) {
      const title = item.label?.replace(/\s+/g, " ").trim();

      if (title && item.href) {
        const fragment = item.href.split("#")[1] ?? "";

        entries.push({
          title,
          href: item.href,
          level,
          spineIndex: findSpineIndex(book, item.href),
          fragment,
        });
      }

      visit(item.subitems, level + 1);
    }
  };

  visit(book.navigation.toc as NavItem[], 0);

  return entries;
}

export function getEpubPosition(
  book: EpubBookLike,
  locator: string,
) {
  try {
    const position = book.locations.locationFromCfi(locator);

    if (position === -1 || position === undefined) {
      return null;
    }

    const numericPosition = Number(position);

    if (!Number.isFinite(numericPosition)) {
      return null;
    }

    return numericPosition;
  } catch {
    return null;
  }
}
///
