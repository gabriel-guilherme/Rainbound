"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

const WIDE_QUERY = "(min-width: 640px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(WIDE_QUERY);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
}

/*
 * Filtros que dá para esconder (Catálogo do Explorar, status da estante),
 * para sobrar tela para os livros. Sem escolha da pessoa, começam abertos
 * do sm para cima e fechados no celular; a escolha fica enquanto ela
 * navega (trocar um filtro renderiza a página de novo, mas este componente
 * continua). `active`: quantos filtros estão ligados (selo no botão).
 */
export default function CollapsibleFilters({ active, children }: { active: number; children: ReactNode }) {
  const isWide = useSyncExternalStore(subscribe, () => window.matchMedia(WIDE_QUERY).matches, () => true);
  const [choice, setChoice] = useState<boolean | null>(null);
  const open = choice ?? isWide;
  const panelId = useId();

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setChoice(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex cursor-pointer items-center gap-2 self-start px-2.5 py-1 text-xs font-medium uppercase tracking-widest text-contrast/80 ring-1 ring-inset ring-contrast/15 transition-colors hover:bg-primary hover:text-contrast"
      >
        <SlidersHorizontal size={14} aria-hidden="true" />
        {open ? "Esconder filtros" : "Filtros"}
        {active > 0 && (
          <span className="bg-danger px-1.5 text-[0.65rem] tabular-nums tracking-normal text-primary">{active}</span>
        )}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      <div id={panelId} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
