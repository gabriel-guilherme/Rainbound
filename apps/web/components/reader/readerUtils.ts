/*
 * As regras do leitor ficam no core (reading/readerRules.ts), iguais às do
 * app: sentido, porcentagem, locators, sumário e capítulo atual do EPUB.
 */
export {
  buildTocEntries,
  calculateProgress,
  findCurrentChapter,
  getComicPage,
  getEpubPosition,
  getPdfPage,
  getReadingDirection,
  isValidEpubLocator,
  type TocEntry,
} from "@rainbound/core/reading/readerRules";
