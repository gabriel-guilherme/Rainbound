import { ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";

import ShelfDialogButton from "@/components/shelves/ShelfDialogButton";
import { shelfTitleColor, type ShelfSummary } from "@/lib/shelves/rules";

type ShelfPageHeaderProps = {
  label: string;
  name: string;
  total: number;
  shelf?: ShelfSummary & { bookIds: number[] };
};

/*
 * Cabeçalho de uma prateleira aberta na estante (/library?tipo=... ou
 * ?prateleira=...), no lugar de "Minha estante".
 */
export default function ShelfPageHeader({ label, name, total, shelf }: ShelfPageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-6">
      <Link
        href="/library"
        className="inline-flex items-center gap-2 self-start py-1 pr-2 text-sm uppercase tracking-widest text-contrast/60 transition-colors hover:text-danger"
      >
        <ArrowLeft size={22} aria-hidden="true" />
        Minha estante
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="text-xs font-medium uppercase tracking-widest text-contrast/55">
            {label}
          </span>

          <h1
            className="title-shelf min-w-0 break-words text-5xl text-contrast sm:text-6xl"
            style={shelf ? { color: shelfTitleColor(shelf.color) } : undefined}
          >
            {name}
          </h1>

          <p className="text-[15px] text-contrast/70">
            {shelf?.description && <>{shelf.description} · </>}
            <span className="tabular-nums text-contrast/50">
              {total} {total === 1 ? "item" : "itens"}
            </span>
          </p>
        </div>

        {shelf && (
          <div className="flex flex-wrap gap-2 max-sm:w-full">
            <ShelfDialogButton
              shelf={shelf}
              className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 max-sm:flex-1"
            >
              <Pencil size={16} aria-hidden="true" />
              Editar
            </ShelfDialogButton>
            <ShelfDialogButton
              shelf={shelf}
              className="btn-shelf bg-danger text-primary hover:bg-contrast max-sm:flex-1"
            >
              <Plus size={18} aria-hidden="true" />
              Colocar livros
            </ShelfDialogButton>
          </div>
        )}
      </div>
    </div>
  );
}
