"use client";

import { BookMarked, Eye, Library, Trash2 } from "lucide-react";

import ActionMenu from "./ActionMenu";
import { useLibrarySelection } from "./LibrarySelection";

/*
 * Celular: as ações da seleção em botões grandes no pé da tela (status,
 * prateleira, privacidade, apagar), perto do polegar. No computador elas
 * ficam na barra da seleção (SelectionToolbar).
 */
export default function SelectionActionBar() {
  const selection = useLibrarySelection();

  if (!selection) return null;

  const { actions } = selection;

  return (
    <nav
      aria-label="Ações da seleção"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 gap-1 border-t border-contrast/15 bg-primary px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] shadow-[0_-8px_0_rgb(0_0_0/0.35)] sm:hidden"
    >
      <ActionMenu
        variant="tile"
        label="Status"
        icon={<BookMarked size={20} aria-hidden="true" />}
        items={actions.statusItems}
        disabled={!actions.hasBooks || actions.isPending}
      />
      <ActionMenu
        variant="tile"
        label="Prateleira"
        icon={<Library size={20} aria-hidden="true" />}
        items={actions.shelfItems}
        disabled={!actions.hasBooks || actions.isPending || actions.shelfItems.length === 0}
      />
      <ActionMenu
        variant="tile"
        label="Privacidade"
        icon={<Eye size={20} aria-hidden="true" />}
        items={actions.privacyItems}
        disabled={!actions.hasBooks || actions.isPending}
      />
      <button
        type="button"
        onClick={actions.remove}
        disabled={!actions.hasAny || actions.isPending}
        className="flex h-15 cursor-pointer flex-col items-center justify-center gap-1 bg-danger text-xs font-semibold text-primary transition-colors disabled:opacity-40"
      >
        <Trash2 size={20} aria-hidden="true" />
        Apagar
      </button>
    </nav>
  );
}
