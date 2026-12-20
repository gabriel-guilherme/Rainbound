import type { SpineBook } from "@rainbound/core/books/spine";

/*
 * Link de um livro dos widgets (Parados). Os textos de progresso ficam no
 * core (books/progressLabels.ts).
 */

/* Com arquivo, abre o leitor; sem arquivo, a página do livro. */
export function continueHref(book: SpineBook) {
  return book.hasFile ? `/read/${book.id}` : `/library/${book.id}`;
}
