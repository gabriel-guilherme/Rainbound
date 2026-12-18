"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { useLibrarySelection } from "./LibrarySelection";

/*
 * Capa (ou outro item) que a seleção em massa marca: com a seleção ligada,
 * tocar marca e desmarca em vez de abrir o livro, e aparece a caixa no
 * canto. Fora dela (ou fora da estante), não muda nada.
 */
export default function SelectableItem({
  id,
  label,
  children,
}: {
  id: number;
  label: string;
  children: ReactNode;
}) {
  const selection = useLibrarySelection();
  const active = Boolean(selection?.active);
  const selected = Boolean(selection?.isSelected("book", id));

  return (
    <div
      className={`relative ${active ? "cursor-pointer" : ""}`}
      onClickCapture={
        active
          ? (event) => {
              event.preventDefault();
              event.stopPropagation();
              selection?.toggle("book", id);
            }
          : undefined
      }
    >
      <div className={active && selected ? "opacity-70" : undefined}>{children}</div>

      {active && (
        <span
          role="checkbox"
          aria-checked={selected}
          aria-label={`Marcar ${label}`}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault();
              selection?.toggle("book", id);
            }
          }}
          className={`absolute left-2 top-2 flex size-7 items-center justify-center border-2 shadow-hard-sm transition-colors ${
            selected ? "border-contrast bg-danger text-primary" : "border-contrast/70 bg-darkest/80 text-transparent"
          }`}
        >
          <Check size={16} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
    </div>
  );
}
