import { formatCreators } from "@rainbound/core/books/creators";
import { estimatePages, type SpineBook } from "@rainbound/core/books/spine";
import { formatReadPages } from "@rainbound/core/reading/pages";

/* Ajudantes dos widgets de livros (os mesmos de components/widgets/parts/bookItem.ts no site). */

export function clampProgress(book: SpineBook) {
  return Math.round(Math.min(Math.max(book.percentage, 0), 100));
}

/* "45% lido · pág. 36 de 186" (no site as páginas aparecem ao passar o mouse; aqui, juntas). */
export function progressLabel(book: SpineBook, suffix = "") {
  const percent = `${clampProgress(book)}%${suffix ? ` ${suffix}` : ""}`;

  return book.readPages ? `${percent} · ${formatReadPages(book.readPages)}` : percent;
}

export function creatorsLabel(creator: string | null) {
  return formatCreators(creator) || "Autor desconhecido";
}

/*
 * Quanto falta: páginas de verdade (PDF, CBZ, registro manual), páginas
 * estimadas pelo total do livro (EPUB, com "~") ou, sem nenhum total, a %.
 */
export function remainingLabel(book: SpineBook) {
  const progress = clampProgress(book);

  if (book.readPages) return formatPagesLeft(book.readPages.total - book.readPages.current, "");

  const pages = estimatePages(book.format, book.totalPositions, book.pageCount);

  if (pages) return formatPagesLeft(Math.ceil((pages * (100 - progress)) / 100), "~");

  return `faltam ${100 - progress}%`;
}

function formatPagesLeft(pages: number, prefix: string) {
  const left = Math.max(pages, 1);

  return `${left === 1 ? "falta" : "faltam"} ${prefix}${left} pág.`;
}

/* "há 1 dia", "há 47 dias". */
export function formatDaysAgo(days: number) {
  return `há ${days} ${days === 1 ? "dia" : "dias"}`;
}
