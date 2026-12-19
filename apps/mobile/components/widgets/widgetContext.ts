import { createContext, useContext } from "react";

import type { SpineBook } from "@rainbound/core/books/spine";

/*
 * O que cada widget do Início recebe de onde está montado, sem passar de
 * mão em mão: abrir as ações dele (segurar) e abrir um livro (tocar).
 */
export type WidgetContextValue = {
  /* Segurar o widget (ou um livro dentro dele): gaveta com visual, mover e tirar. */
  openActions: () => void;
  /* Tocar num livro: a gaveta com o resumo dele (`mine` falso: livro de outra pessoa, sem o atalho para a página). */
  openBook: (book: SpineBook, mine?: boolean) => void;
  /* As ações deste widget estão abertas (o cartão fica marcado). */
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
