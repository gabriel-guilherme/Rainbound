import type { ReactNode } from "react";

import LibraryHeader from "./LibraryHeader";

/*
 * A moldura de todas as visões da estante: o cabeçalho (título, contagem,
 * espaço e "Adicionar"), as abas, a linha da prateleira aberta, a barra de
 * filtros e, embaixo, o conteúdo da visão.
 */
export default function LibraryFrame({
  storage,
  count,
  tabs,
  actions,
  filterBar,
  children,
}: {
  storage: { used: number; limit: number };
  count: ReactNode;
  tabs: ReactNode;
  actions?: ReactNode;
  filterBar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 pt-32">
      <LibraryHeader storage={storage} count={count} />
      {tabs}
      {actions}
      {filterBar}
      {children}
    </div>
  );
}
