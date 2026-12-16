"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { setBookSpineColor } from "@/app/(main)/library/[id]/actions";
import { setSeriesSpineColor } from "@/app/(main)/library/series/actions";
import { findSpineColor, SPINE_COLORS } from "@rainbound/core/books/spineColors";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";

type SpineColorPickerProps = {
  target: { kind: "book" | "series"; id: number };
  initialColor: string | null;
  autoBackground: string;
};

/*
 * Escolha da cor da lombada: um botão com a amostra abre as cores. Salva
 * na hora; volta atrás se der erro.
 */
export default function SpineColorPicker({ target, initialColor, autoBackground }: SpineColorPickerProps) {
  const [color, setColor] = useState(initialColor);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState(false);
  const [isPending, startTransition] = useTransition();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useKeepInViewport(panelRef, isOpen);

  /* Fecha ao clicar fora ou com Esc. */
  useEffect(() => {
    if (!isOpen) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  function choose(next: string | null) {
    const previous = color;

    setColor(next);
    setError(false);

    startTransition(async () => {
      try {
        const save = target.kind === "series" ? setSeriesSpineColor : setBookSpineColor;
        const result = await save(target.id, next);

        if (result.error) throw new Error(result.error);
      } catch {
        setColor(previous);
        setError(true);
      }
    });
  }

  const current = findSpineColor(color);
  const options = [
    { id: null, label: "Automática", background: autoBackground },
    ...SPINE_COLORS.map(({ id, label, background }) => ({ id, label, background })),
  ];

  return (
    <div ref={rootRef} className="relative flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        disabled={isPending}
        title={target.kind === "series" ? "Cor da lombada de todos os volumes" : "Cor da lombada"}
        className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-medium text-contrast/70 ring-1 ring-inset ring-contrast/25 transition-colors hover:bg-contrast/10 hover:text-contrast disabled:cursor-wait"
      >
        <span
          aria-hidden="true"
          className="h-3.5 w-2.5 ring-1 ring-contrast/30"
          style={{ background: current?.background ?? autoBackground }}
        />
        Lombada: {current?.label ?? "automática"}
      </button>

      {error && <span className="text-xs text-danger">Não foi possível salvar.</span>}

      {isOpen && (
        <div
          ref={panelRef}
          role="radiogroup"
          aria-label={target.kind === "series" ? "Cor da lombada dos volumes" : "Cor da lombada"}
          className="absolute left-0 top-full z-20 mt-2 flex w-64 flex-col gap-2 bg-primary p-3 shadow-hard ring-1 ring-contrast/10 max-w-[calc(100vw-1rem)]"
        >
          {target.kind === "series" && (
            <p className="text-xs text-contrast/65">Vale para todos os volumes da série.</p>
          )}

          <div className="grid grid-cols-6 gap-2">
            {options.map((option) => {
              const isCurrent = option.id === (current?.id ?? null);

              return (
                <button
                  key={option.id ?? "auto"}
                  type="button"
                  role="radio"
                  aria-checked={isCurrent}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => choose(option.id)}
                  className={`relative flex h-10 cursor-pointer items-center justify-center ring-1 transition-transform hover:-translate-y-0.5 ${
                    isCurrent ? "ring-2 ring-contrast" : "ring-contrast/20"
                  }`}
                  style={{ background: option.background }}
                >
                  {option.id === null && (
                    <span aria-hidden="true" className="text-[10px] font-bold text-contrast mix-blend-difference">
                      A
                    </span>
                  )}
                  {isCurrent && option.id !== null && (
                    <Check size={14} aria-hidden="true" className="text-contrast mix-blend-difference" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
