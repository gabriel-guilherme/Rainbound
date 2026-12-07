"use client";

import { createContext, useContext } from "react";

/*
 * Minimizar uma prateleira na hora (ShelfArticle), antes de a arrumação
 * salva na conta voltar do servidor: a seta (ShelfControls) troca o estado
 * aqui e a prateleira fecha ou abre animando. Fora de uma ShelfArticle,
 * null (a seta só salva).
 */
export const ShelfCollapseContext = createContext<{
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
} | null>(null);

export function useShelfCollapse() {
  return useContext(ShelfCollapseContext);
}
