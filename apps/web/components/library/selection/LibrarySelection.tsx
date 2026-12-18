"use client";

import { useSearchParams } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import SelectionActionBar from "./SelectionActionBar";
import { useSelectionActions, type SelectionActions } from "./useSelectionActions";

export type SelectionKind = "book" | "shelf";

export type LibrarySelection = {
  active: boolean;
  start: () => void;
  stop: () => void;
  books: ReadonlySet<number>;
  shelves: ReadonlySet<number>;
  toggle: (kind: SelectionKind, id: number) => void;
  isSelected: (kind: SelectionKind, id: number) => boolean;
  allMarked: boolean;
  pageCount: number;
  selectAll: () => void;
  clear: () => void;
  actions: SelectionActions;
  reportPageBooks: (ids: number[] | null) => void;
};

const SelectionContext = createContext<LibrarySelection | null>(null);

export function useLibrarySelection() {
  return useContext(SelectionContext);
}

function toggled(set: ReadonlySet<number>, id: number) {
  const next = new Set(set);

  if (next.has(id)) next.delete(id);
  else next.add(id);

  return next;
}

/*
 * Seleção em massa da estante: "Selecionar" (na barra de filtros) liga; a
 * própria barra vira a das ações (SelectionToolbar) e, no celular, os
 * botões das ações ficam no pé da tela (SelectionActionBar). Tocar num
 * livro (lombada ou capa) ou na caixa de uma prateleira marca. Esc ou
 * "Concluir" sai. Trocar de página, filtro ou prateleira limpa o que
 * estava marcado (o que se vê é outro).
 *
 * `pageBookIds`: os livros na tela ("Marcar todos"); `shelves`: as da
 * pessoa (colocar numa delas); `openShelfId`: a aberta (tirar dela).
 */
export default function LibrarySelectionProvider({
  pageBookIds,
  shelves,
  openShelfId,
  children,
}: {
  pageBookIds: number[];
  shelves: { id: number; name: string }[];
  openShelfId: number | null;
  children: ReactNode;
}) {
  const [active, setActive] = useState(false);
  const [books, setBooks] = useState<ReadonlySet<number>>(new Set());
  const [selectedShelves, setSelectedShelves] = useState<ReadonlySet<number>>(new Set());
  const [reportedIds, setReportedIds] = useState<number[] | null>(null);
  const visibleIds = reportedIds ?? pageBookIds;

  const clear = useCallback(() => {
    setBooks(new Set());
    setSelectedShelves(new Set());
  }, []);

  const stop = useCallback(() => {
    setActive(false);
    clear();
  }, [clear]);

  /* Outra página, filtro ou prateleira: o que estava marcado não está mais na tela. */
  const searchKey = useSearchParams().toString();
  const [shownKey, setShownKey] = useState(searchKey);

  if (searchKey !== shownKey) {
    setShownKey(searchKey);
    setBooks(new Set());
    setSelectedShelves(new Set());
  }

  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") stop();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [active, stop]);

  const actions = useSelectionActions({
    books,
    shelves: selectedShelves,
    shelfOptions: shelves,
    openShelfId,
    onDone: clear,
  });

  const allMarked = visibleIds.length > 0 && visibleIds.every((id) => books.has(id));

  const value = useMemo<LibrarySelection>(
    () => ({
      active,
      start: () => setActive(true),
      stop,
      books,
      shelves: selectedShelves,
      toggle: (kind, id) => {
        if (kind === "book") setBooks((current) => toggled(current, id));
        else setSelectedShelves((current) => toggled(current, id));
      },
      isSelected: (kind, id) => (kind === "book" ? books.has(id) : selectedShelves.has(id)),
      allMarked,
      pageCount: visibleIds.length,
      selectAll: () => setBooks(new Set(visibleIds)),
      clear,
      actions,
      reportPageBooks: setReportedIds,
    }),
    [active, stop, books, selectedShelves, allMarked, visibleIds, clear, actions],
  );

  return (
    <SelectionContext.Provider value={value}>
      {children}

      {/* Celular: espaço no fim da página para os botões do pé não cobrirem a última fileira. */}
      {active && <div aria-hidden="true" className="h-28 sm:hidden" />}

      {active && <SelectionActionBar />}
    </SelectionContext.Provider>
  );
}
