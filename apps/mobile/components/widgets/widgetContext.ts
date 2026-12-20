import { createContext, useContext } from "react";

import type { SpineBook } from "@rainbound/core/books/spine";

/*
 * O que cada widget recebe de onde está montado: abrir as ações (segurar) e
 * abrir um livro (tocar).
 */
export type WidgetContextValue = {
  openActions: () => void;
  /* Tocar num livro: a gaveta com o resumo dele (`mine` falso: livro de outra pessoa, sem o atalho para a página). */
  openBook: (book: SpineBook, mine?: boolean) => void;
  active: boolean;
};

export const WidgetContext = createContext<WidgetContextValue>({
  openActions: () => {},
  openBook: () => {},
  active: false,
});

export function useWidget() {
  return useContext(WidgetContext);
}
