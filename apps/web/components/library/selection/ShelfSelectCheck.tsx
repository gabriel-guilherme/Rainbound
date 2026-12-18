"use client";

import { useLibrarySelection } from "./LibrarySelection";

/* Caixa de marcar no cabeçalho de uma prateleira, só com a seleção em massa ligada. */
export default function ShelfSelectCheck({ id, name }: { id: number; name: string }) {
  const selection = useLibrarySelection();

  if (!selection?.active) return null;

  return (
    <input
      type="checkbox"
      checked={selection.isSelected("shelf", id)}
      onChange={() => selection.toggle("shelf", id)}
      aria-label={`Marcar a prateleira ${name}`}
      className="check shrink-0 self-center"
    />
  );
}
