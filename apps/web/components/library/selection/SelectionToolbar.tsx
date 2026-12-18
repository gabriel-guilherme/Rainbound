"use client";

import { BookMarked, CheckSquare, Eye, Library, Trash2 } from "lucide-react";

import ActionMenu from "./ActionMenu";
import { useLibrarySelection } from "./LibrarySelection";

/*
 * A barra de filtros com a seleção ligada (no mesmo lugar, presa no topo
 * ao rolar), clara para ficar claro que é outro modo. Uma linha só, que não
 * quebra: quantos estão marcados, marcar todos da página e "Concluir" (que
 * volta à barra de filtros); no computador também "Limpar", a mensagem e as
 * ações (no celular elas ficam no pé da tela, SelectionActionBar, e a
 * mensagem desce para uma segunda linha).
 */
export default function SelectionToolbar() {
  const selection = useLibrarySelection();

  if (!selection) return null;

  const { actions } = selection;

  return (
    <div className="bg-contrast text-primary">
      <div className="flex items-center gap-2 py-1.5 pr-1.5 pl-3">
        <CheckSquare size={18} aria-hidden="true" className="shrink-0 max-sm:hidden" />
        <p aria-live="polite" className="min-w-0 truncate font-display text-xl font-extrabold uppercase tabular-nums">
          {actions.summary}
        </p>

        {selection.pageCount > 0 && (
          <button
            type="button"
            onClick={selection.allMarked ? selection.clear : selection.selectAll}
            className="h-10 shrink-0 cursor-pointer px-2 text-sm underline underline-offset-4"
          >
            <span className="sm:hidden">{selection.allMarked ? "Nenhum" : "Todos"}</span>
            <span className="max-sm:hidden">
              {selection.allMarked ? "Desmarcar todos" : `Marcar os ${selection.pageCount} da página`}
            </span>
          </button>
        )}

        {actions.hasAny && !selection.allMarked && (
          <button
            type="button"
            onClick={selection.clear}
            className="h-10 shrink-0 cursor-pointer px-2 text-sm text-primary/75 max-sm:hidden"
          >
            Limpar
          </button>
        )}

        {actions.message && <p className="min-w-0 truncate px-2 text-sm text-primary/80 max-sm:hidden">{actions.message}</p>}

        <span className="flex-1" />

        <div className="flex shrink-0 items-center gap-2 max-sm:hidden" aria-busy={actions.isPending}>
          <ActionMenu
            variant="toolbar"
            label="Status"
            icon={<BookMarked size={16} aria-hidden="true" />}
            items={actions.statusItems}
            disabled={!actions.hasBooks || actions.isPending}
          />
          {actions.shelfItems.length > 0 && (
            <ActionMenu
              variant="toolbar"
              label="Prateleira"
              icon={<Library size={16} aria-hidden="true" />}
              items={actions.shelfItems}
              disabled={!actions.hasBooks || actions.isPending}
            />
          )}
          <ActionMenu
            variant="toolbar"
            label="Privacidade"
            icon={<Eye size={16} aria-hidden="true" />}
            items={actions.privacyItems}
            disabled={!actions.hasBooks || actions.isPending}
          />
          <span aria-hidden="true" className="mx-1 h-6 w-px bg-primary/25" />
          <button
            type="button"
            onClick={actions.remove}
            disabled={!actions.hasAny || actions.isPending}
            className="flex h-10 cursor-pointer items-center gap-2 bg-danger px-3.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-contrast disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 size={16} aria-hidden="true" />
            {actions.isPending ? "Aguarde..." : "Apagar"}
          </button>
        </div>

        <button
          type="button"
          onClick={selection.stop}
          title="Sair da seleção (Esc)"
          className="h-10 shrink-0 cursor-pointer bg-primary px-4 font-display text-lg font-extrabold uppercase tracking-wide text-contrast transition-colors hover:bg-darkest"
        >
          Concluir
        </button>
      </div>

      {actions.message && <p className="px-3 pb-2 text-sm text-primary/80 sm:hidden">{actions.message}</p>}
    </div>
  );
}
