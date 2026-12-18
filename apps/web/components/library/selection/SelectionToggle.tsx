"use client";

import { CheckSquare } from "lucide-react";

import { useLibrarySelection } from "./LibrarySelection";

/* "Selecionar" na barra da estante: liga a seleção em massa (no celular, só o ícone). */
export default function SelectionToggle() {
  const selection = useLibrarySelection();

  if (!selection) return null;

  return (
    <button
      type="button"
      data-tour="library-select"
      onClick={selection.start}
      aria-label="Selecionar"
      title="Selecionar livros e prateleiras"
      className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 border border-contrast/30 px-3 text-sm text-contrast transition-colors hover:bg-contrast/10 max-sm:size-11 max-sm:px-0"
    >
      <CheckSquare size={17} aria-hidden="true" />
      <span className="max-sm:sr-only">Selecionar</span>
    </button>
  );
}
