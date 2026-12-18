"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { DROPDOWN_MOTION, DROPUP_MOTION } from "@/components/common/dropdownMotion";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";

export type ActionMenuItem = { key: string; label: ReactNode; onSelect: () => void };

/*
 * Uma ação da seleção que abre uma lista (status, prateleira, privacidade).
 * `variant`: "toolbar" na barra clara da seleção (computador), abrindo para
 * baixo; "tile" nos botões grandes do pé da tela (celular), abrindo para
 * cima. Fecha ao escolher, ao clicar fora ou com Esc.
 */
export default function ActionMenu({
  label,
  icon,
  items,
  disabled = false,
  variant,
}: {
  label: string;
  icon: ReactNode;
  items: ActionMenuItem[];
  disabled?: boolean;
  variant: "toolbar" | "tile";
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const up = variant === "tile";

  useKeepInViewport(panelRef, open);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    /* Esc fecha só a lista (a seleção, que também ouve o Esc, continua). */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  const buttonClass =
    variant === "tile"
      ? `flex h-15 w-full flex-col items-center justify-center gap-1 text-xs transition-colors disabled:opacity-40 ${
          open ? "bg-contrast/15 text-contrast" : "text-contrast"
        }`
      : `flex h-10 items-center gap-1.5 border px-3 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
          open
            ? "border-primary bg-primary text-contrast"
            : "border-primary/25 text-primary hover:bg-primary/10"
        }`;

  return (
    <div ref={wrapperRef} className={variant === "tile" ? "relative min-w-0" : "relative"}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`cursor-pointer ${buttonClass}`}
      >
        {icon}
        {label}
        {variant === "toolbar" && (
          <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            {...(up ? DROPUP_MOTION : DROPDOWN_MOTION)}
            role="menu"
            aria-label={label}
            className={`absolute z-10 flex max-h-72 min-w-56 flex-col overflow-y-auto border border-contrast/10 bg-primary p-1 text-contrast shadow-hard scrollbar-thin ${
              up ? "bottom-full left-0 mb-2" : "left-0 top-full mt-2"
            }`}
          >
            {items.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  item.onSelect();
                }}
                className="cursor-pointer px-3 py-2.5 text-left text-sm text-contrast/85 transition-colors hover:bg-contrast/10 hover:text-contrast"
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
