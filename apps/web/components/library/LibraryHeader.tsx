import { Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import StorageMeter from "@/components/library/StorageMeter";

/*
 * Cabeçalho da estante numa linha: título, quantos itens e o espaço usado
 * (juntos do título) e, à direita, "Adicionar" (no celular, só o +).
 */
export default function LibraryHeader({
  count,
  storage,
}: {
  count: ReactNode;
  storage: { used: number; limit: number };
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
      <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-5">
        <h1 className="title-shelf text-[30px] text-contrast sm:text-[44px]">Minha estante</h1>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-contrast/60 sm:text-sm">
          {count && <span className="tabular-nums">{count}</span>}
          {count && <span aria-hidden="true">·</span>}
          <span data-tour="library-storage">
            <StorageMeter used={storage.used} limit={storage.limit} compact />
          </span>
        </div>
      </div>

      <Link
        href="/library/new"
        aria-label="Adicionar"
        className="btn-shelf shrink-0 bg-danger text-primary hover:bg-contrast max-sm:size-11 max-sm:p-0"
      >
        <Plus size={18} aria-hidden="true" />
        <span className="max-sm:sr-only">Adicionar</span>
      </Link>
    </div>
  );
}
