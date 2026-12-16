import Link from "next/link";
import { Check } from "lucide-react";

import {
  buildExploreHref,
  CATALOG_KINDS,
  CATALOG_MIN_RATINGS,
  CATALOG_SORTS,
  type ExploreParams,
} from "@rainbound/core/works/params";

const CHIP = "shrink-0 px-2.5 py-1 text-xs font-medium uppercase tracking-widest transition-colors";
const CHIP_ACTIVE = "bg-contrast text-primary";
const CHIP_IDLE = "text-contrast/70 ring-1 ring-inset ring-contrast/15 hover:bg-primary hover:text-contrast";

/*
 * Filtros da aba "Todas as obras" (além do tipo e da busca): obras ou
 * séries, ordem, nota mínima (uma opção por estrela) e esconder as que a
 * pessoa já tem (só com conta). Tudo por link (a página é do
 * servidor); trocar um filtro volta para a página 1. No celular, cada
 * grupo rola de lado numa linha.
 */
export default function CatalogFilters({ params, guest = false }: { params: ExploreParams; guest?: boolean }) {
  const href = (patch: Partial<ExploreParams>) => buildExploreHref({ ...params, ...patch, page: 1 });

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6">
      <nav aria-label="Mostrar" className="scrollbar-none flex items-center gap-1 overflow-x-auto">
        <span className="mr-1 shrink-0 text-[0.65rem] uppercase tracking-[0.2em] text-contrast/60">Mostrar</span>
        {[{ id: null, label: "Tudo" }, ...CATALOG_KINDS].map((kind) => {
          const active = params.kind === kind.id;

          return (
            <Link
              key={kind.id ?? "tudo"}
              href={href({ kind: kind.id })}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`${CHIP} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {kind.label}
            </Link>
          );
        })}
      </nav>

      <nav aria-label="Ordenar" className="scrollbar-none flex items-center gap-1 overflow-x-auto">
        <span className="mr-1 shrink-0 text-[0.65rem] uppercase tracking-[0.2em] text-contrast/60">Ordem</span>
        {CATALOG_SORTS.map((sort) => {
          const active = params.sort === sort.id;

          return (
            <Link
              key={sort.id}
              href={href({ sort: sort.id })}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`${CHIP} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {sort.label}
            </Link>
          );
        })}
      </nav>

      <nav aria-label="Nota mínima" className="scrollbar-none flex items-center gap-1 overflow-x-auto">
        <span className="mr-1 shrink-0 text-[0.65rem] uppercase tracking-[0.2em] text-contrast/60">Nota</span>
        {[null, ...CATALOG_MIN_RATINGS].map((value) => {
          const active = params.minRating === value;

          return (
            <Link
              key={value ?? "qualquer"}
              href={href({ minRating: value })}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`${CHIP} ${active ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              {value ? `★ ${value}+` : "Qualquer"}
            </Link>
          );
        })}
      </nav>

      {!guest && (
        <Link
          href={href({ hideMine: !params.hideMine })}
          scroll={false}
          role="checkbox"
          aria-checked={params.hideMine}
          className="inline-flex min-h-9 items-center gap-2 self-start text-sm text-contrast/80 transition-colors hover:text-contrast lg:self-auto"
        >
          <span
            aria-hidden="true"
            className={`flex size-4 items-center justify-center ring-1 ring-inset ${
              params.hideMine ? "bg-interaction text-primary ring-interaction" : "ring-contrast/40"
            }`}
          >
            {params.hideMine && <Check size={12} strokeWidth={3} />}
          </span>
          Esconder as que já tenho
        </Link>
      )}
    </div>
  );
}
