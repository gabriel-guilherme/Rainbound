import type { Contents, EpubCFI } from "@likecoin/epub-ts";

import type { ReaderProgress } from "../readerData";
import { calculateProgress, EPUB_LOCATION_CHARS, findCurrentChapter, getEpubPosition, type PageInfo, type TocEntry } from "../readerRules";

import type { EpubBook, EpubLocation, Rendition } from "./types";

/*
 * Locations (as posições que dão o progresso em %), com cache, e a leitura
 * da posição atual (página, progresso, capítulo). As mesmas no site e no
 * app: as posições de um batem com as do outro.
 */

const LOCATION_CHARS = EPUB_LOCATION_CHARS;

/*
 * Gerar as locations percorre o livro inteiro e pode levar alguns
 * segundos; o resultado fica em cache por arquivo (no site, o localStorage;
 * no app, o da WebView).
 */
export function locationsCacheKey(bookId: number, bookUrl: string) {
  let path = bookUrl;

  try {
    path = new URL(bookUrl).pathname;
  } catch {
  }

  return `rainbound:epub-locations:v2:${bookId}:${path}:${LOCATION_CHARS}`;
}

export type LocationsCache = { read: (key: string) => string | null; write: (key: string, value: string) => void };

/* Cache no localStorage (falhas, como armazenamento cheio, só deixam sem cache). */
export const localStorageLocations: LocationsCache = {
  read: (key) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Sem cache: gera de novo na próxima vez. */
    }
  },
};

/*
 * Carrega as locations do cache ou gera (e guarda) na primeira vez.
 *
 * O epub-ts gera as locations sem repassar o tipo do capítulo: um XHTML
 * com extensão .htm/.html é lido como HTML, e tags como `<a id="x"/>`
 * engolem o texto seguinte. As posições deixam de bater com as da tela e a
 * página mostrada trava e pula. Com o `request` trocado, o capítulo é lido
 * igual nos dois casos.
 */
export async function loadLocations(book: EpubBook, cacheKey: string, cache: LocationsCache = localStorageLocations) {
  const cached = cache.read(cacheKey);

  if (cached) {
    book.locations.load(cached);
  } else {
    (book.locations as unknown as { request: EpubBook["load"] }).request = book.load.bind(book);
    await book.locations.generate(LOCATION_CHARS);
    cache.write(cacheKey, book.locations.save());
  }
}

/*
 * Página, progresso e capítulo de uma posição do epub-ts (evento
 * "relocated"). Null quando a posição não está nas locations.
 */
export function readLocation(
  book: EpubBook,
  rendition: Rendition,
  tocEntries: TocEntry[],
  epubCfi: EpubCFI,
  location: EpubLocation,
): { pageInfo: PageInfo; progress: ReaderProgress } | null {
  const cfi = location.start.cfi;

  if (!cfi) return null;

  const startPosition = getEpubPosition(book, cfi);

  if (startPosition === null) return null;

  const totalPositions = book.locations.length();
  /*
   * A última tela começa algumas posições antes do fim; nela o
   * livro conta como terminado (última página, 100%).
   */
  const currentPosition = location.atEnd
    ? Math.max(totalPositions - 1, startPosition)
    : startPosition;
  const percentage = calculateProgress(currentPosition + 1, totalPositions);

  /*
   * Capítulo pela última posição visível: se o título de um
   * capítulo aparece na tela, o cabeçalho já mostra ele.
   */
  const sectionIndex = location.end.index;
  const endCfi = location.end.cfi;

  const chapter = findCurrentChapter(tocEntries, sectionIndex, (fragment) => {
    const contents = (rendition.getContents() as Contents[]).find(
      (item) => item.sectionIndex === sectionIndex,
    );
    const anchor = contents?.document.getElementById(fragment);

    if (!contents || !anchor || !endCfi) return true;

    try {
      return epubCfi.compare(contents.cfiFromNode(anchor), endCfi) <= 0;
    } catch {
      return true;
    }
  });

  return {
    pageInfo: {
      currentPage: currentPosition + 1,
      totalPages: totalPositions,
      progress: percentage,
      atStart: Boolean(location.atStart),
      atEnd: Boolean(location.atEnd),
      chapterTitle: chapter?.title ?? "",
      chapterHref: chapter?.href,
    },
    progress: {
      currentPosition,
      totalPositions,
      percentage,
      locator: cfi,
    },
  };
}

export function locationContains(epubCfi: EpubCFI, location: EpubLocation, cfi: string) {
  const { start, end } = location;

  if (!start.cfi || !end.cfi) return false;

  try {
    return epubCfi.compare(start.cfi, cfi) <= 0 && epubCfi.compare(cfi, end.cfi) <= 0;
  } catch {
    return false;
  }
}
