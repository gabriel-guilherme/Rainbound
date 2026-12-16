import type { ReactNode } from "react";

import StorageMeter from "@/components/library/StorageMeter";

/* Cabeçalho da estante: título, quantos itens e o espaço usado pelos arquivos. */
export default function LibraryHeader({
  count,
  storage,
}: {
  count: ReactNode;
  storage: { used: number; limit: number };
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <h1 className="title-shelf text-5xl text-contrast sm:text-6xl">Minha estante</h1>

      <div data-tour="library-storage" className="flex w-full flex-col gap-3 sm:w-64">
        {count && (
          <p className="text-sm tabular-nums text-contrast/50 sm:text-right">{count}</p>
        )}

        <StorageMeter used={storage.used} limit={storage.limit} />
      </div>
    </div>
  );
}
