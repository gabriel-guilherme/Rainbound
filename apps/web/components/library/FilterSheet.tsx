"use client";

import { motion, useDragControls, type PanInfo } from "motion/react";
import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { sortOptions, type SortOption } from "@rainbound/core/books/library";
import type { ReadingStatus } from "@rainbound/db/enums";

import StatusChips from "./StatusChips";
import SwitchTile from "./SwitchTile";

const SHEET = {
  initial: { y: "100%" },
  animate: { y: 0 },
  exit: { y: "100%" },
  transition: { duration: 0.24, ease: [0.2, 0.8, 0.2, 1] },
} as const;

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

const GROUP_LABEL ="mb-2 text-[11px] uppercase tracking-widest text-contrast/60";

/* Arrastar para baixo além disso (ou rápido) fecha, como tocar fora. */
const CLOSE_DISTANCE = 100;
const CLOSE_VELOCITY = 500;

const VEIL = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] },
} as const;

/*
 * Gaveta de filtros do celular (o botão "Filtros" da barra da estante), em
 * grade de blocos: status (com a faixa na cor de cada um), a exibição
 * (lombadas ou capas com a miniatura, agrupar por prateleira e "Sem
 * séries", que dizem se estão ligados) e, por último, a ordem. Cada escolha vale na hora (a
 * estante atrás já muda); o botão do pé mostra quantos ficaram e fecha.
 * Sai também por Esc, tocando fora ou arrastando para baixo pela alça e
 * pelo título (o meio rola). Enquanto aberta, a página atrás não rola.
 * Vai no <body> (portal) para ficar por cima de tudo.
 */
export default function FilterSheet({
  status,
  marker,
  onStatus,
  hideSeries,
  onHideSeries,
  sort,
  onSort,
  viewToggle,
  groupToggle,
  resultLabel,
  onClear,
  onClose,
}: {
  status?: ReadingStatus;
  marker: "dot" | "ribbon";
  onStatus: (next: ReadingStatus | null) => void;
  /* undefined: a aba não tem "Sem séries". */
  hideSeries?: boolean;
  onHideSeries: (next: boolean) => void;
  /* null: a aba não tem ordem (séries). */
  sort: SortOption | null;
  onSort: (next: SortOption) => void;
  /* Lombadas e capas em blocos (ViewToggle "tiles"). */
  viewToggle?: ReactNode;
  /* "Agrupar por prateleira" em bloco (ShelvesToggle "sheet"). */
  groupToggle?: ReactNode;
  /* "Ver 12 livros". */
  resultLabel: string;
  onClear: () => void;
  onClose: () => void;
}) {
  const dragControls = useDragControls();
  const sheetRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  /* O foco entra pelo título e, ao fechar, volta para quem abriu (o botão "Filtros"). */
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    titleRef.current?.focus({ preventScroll: true });

    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  function trapTab(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !sheetRef.current) return;

    const focusable = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (!first || !last) return;

    const active = document.activeElement;

    if (event.shiftKey && (active === first || active === titleRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* A página atrás não rola enquanto a gaveta está aberta. */
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;

    root.style.overflow = "hidden";

    return () => {
      root.style.overflow = previous;
    };
  }, []);

  function handleDragEnd(_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) {
    if (info.offset.y > CLOSE_DISTANCE || info.velocity.y > CLOSE_VELOCITY) onClose();
  }

  return createPortal(
    <div className="fixed inset-0 z-50 sm:hidden">
      <motion.button
        type="button"
        aria-label="Fechar os filtros"
        onClick={onClose}
        {...VEIL}
        className="absolute inset-0 cursor-default touch-none bg-scrim"
      />

      <motion.section
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-sheet-title"
        onKeyDown={trapTab}
        {...SHEET}
        drag="y"
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={handleDragEnd}
        className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col border-t border-contrast/15 bg-primary shadow-[0_-8px_0_rgb(0_0_0/0.35)]"
      >
        {/* Alça e título: puxam a gaveta (touch-none: o navegador não rola a página com o dedo aqui). */}
        <div onPointerDown={(event) => dragControls.start(event)} className="shrink-0 cursor-grab touch-none">
          <span aria-hidden="true" className="mx-auto mt-2.5 mb-1 block h-1 w-10 bg-contrast/30" />

          <div className="flex items-center justify-between px-4 pb-2">
            <h2 ref={titleRef} id="filter-sheet-title" tabIndex={-1} className="title-shelf text-2xl outline-none">
              Filtros
            </h2>
            <button
              type="button"
              onClick={onClear}
              onPointerDown={(event) => event.stopPropagation()}
              className="h-11 cursor-pointer px-1 text-sm text-interaction"
            >
              Limpar tudo
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4 scrollbar-thin">
          <div>
            <p className={GROUP_LABEL}>Status</p>
            <div role="group" aria-label="Status" className="grid grid-cols-2 gap-1.5">
              <StatusChips status={status} onChange={onStatus} marker={marker} size="tiles" />
            </div>
          </div>

          {(viewToggle || groupToggle || hideSeries !== undefined) && (
            <div>
              <p className={GROUP_LABEL}>Exibição</p>
              <div className="grid grid-cols-2 gap-1.5">
                {viewToggle}
                {groupToggle}
                {hideSeries !== undefined && (
                  <SwitchTile label="Sem séries" checked={hideSeries} onChange={onHideSeries} />
                )}
              </div>
            </div>
          )}

          {sort && (
            <div>
              <p className={GROUP_LABEL}>Ordem</p>
              <div role="radiogroup" aria-label="Ordem" className="grid grid-cols-2 gap-1.5">
                {sortOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={sort === option.value}
                    onClick={() => onSort(option.value)}
                    className={`h-12 cursor-pointer px-2 text-sm font-semibold transition-colors ${
                      sort === option.value ? "bg-contrast text-primary" : "bg-contrast/6 text-contrast hover:bg-contrast/10"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-contrast/10 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="btn-shelf h-13 w-full bg-danger text-xl text-primary hover:bg-contrast"
          >
            {resultLabel}
          </button>
        </div>
      </motion.section>
    </div>,
    document.body,
  );
}
