import { Pencil, Plus } from "lucide-react";
import type { ReactNode } from "react";

import ShelfDialogButton from "@/components/shelves/ShelfDialogButton";
import { shelfTitleColor, type ShelfSummary } from "@rainbound/core/shelves/rules";

/*
 * Linha da prateleira aberta, logo abaixo das abas: na sua (que ganha uma
 * aba enquanto aberta), o nome na cor dela, a descrição, Editar e Colocar
 * livros; na de séries, Nova série (por `actions`).
 */
export default function ShelfActions({
  shelf,
  actions,
}: {
  shelf?: ShelfSummary & { bookIds: number[] };
  actions?: ReactNode;
}) {
  if (!shelf && !actions) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      {shelf && (
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="title-shelf min-w-0 break-words text-3xl" style={{ color: shelfTitleColor(shelf.color) }}>
            {shelf.name}
          </h2>
          {shelf.description && <p className="text-[15px] text-contrast/70">{shelf.description}</p>}
        </div>
      )}

      <div className="ml-auto flex flex-wrap gap-2 max-sm:w-full">
        {actions}

        {shelf && (
          <>
            <ShelfDialogButton
              shelf={shelf}
              className="btn-shelf py-1.5 text-base text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 max-sm:flex-1"
            >
              <Pencil size={16} aria-hidden="true" />
              Editar
            </ShelfDialogButton>
            <ShelfDialogButton
              shelf={shelf}
              className="btn-shelf bg-danger py-1.5 text-base text-primary hover:bg-contrast max-sm:flex-1"
            >
              <Plus size={18} aria-hidden="true" />
              Colocar livros
            </ShelfDialogButton>
          </>
        )}
      </div>
    </div>
  );
}
