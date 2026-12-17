"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { DROPDOWN_MOTION } from "@/components/common/dropdownMotion";
import { useKeepInViewport } from "@/components/common/useKeepInViewport";

/*
 * Gaveta do celular: sobe do pé da tela ao abrir e desce ao fechar, como
 * as janelas. No computador, cai do botão como os outros menus.
 */
const SHEET_MOTION = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 24 },
  transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] },
} as const;

const WIDE_QUERY = "(min-width: 40rem)";

type HeaderActionWindowProps = {
  isOpen: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  label: string;
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  buttonClassName?: string;
  panelClassName?: string;
  tour?: string;
  /*
   * Celular: "top" abre embaixo do cabeçalho; "sheet" abre como gaveta no
   * pé da tela (o conteúdo fica visível em cima, ex.: ver o texto mudar).
   */
  mobilePlacement?: "top" | "sheet";
};

export default function HeaderActionWindow({
  isOpen,
  onOpenChange,
  label,
  icon,
  children,
  disabled = false,
  buttonClassName = "",
  panelClassName = "",
  tour,
  mobilePlacement = "top",
}: HeaderActionWindowProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  /* Há conteúdo abaixo do que aparece (o painel rola): mostra o aviso. */
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  useEffect(() => {
    const scroller = scrollRef.current;

    if (!isOpen || !scroller) return;

    const update = () => {
      setHasMoreBelow(scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 8);
    };

    update();
    scroller.addEventListener("scroll", update, { passive: true });

    /* O conteúdo muda de altura (ex.: troca de seção) e a tela gira. */
    const observer = new ResizeObserver(update);

    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);

    return () => {
      scroller.removeEventListener("scroll", update);
      observer.disconnect();
      /* Ao reabrir, o aviso não pisca com o valor da vez anterior. */
      setHasMoreBelow(false);
    };
  }, [isOpen]);

  const reduceMotion = useReducedMotion();

  /* Só importa com o painel aberto, que nunca vem do servidor. */
  const isWide = typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches;

  /*
   * No computador o painel fica preso ao botão e pode vazar da tela. No
   * celular ele já ocupa a largura toda (fixed): o hook o empurraria para
   * o lado tentando deixar folga nas duas bordas.
   */
  useKeepInViewport(panelRef, isOpen && isWide);

  const panelMotion = mobilePlacement === "sheet" && !isWide ? SHEET_MOTION : DROPDOWN_MOTION;

  function scrollToMore() {
    const scroller = scrollRef.current;

    if (!scroller) return;

    scroller.scrollBy({ top: scroller.clientHeight * 0.7, behavior: reduceMotion ? "auto" : "smooth" });
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  return (
    <div ref={wrapperRef} data-tour={tour} className="relative">
      <button
        type="button"
        onClick={() => onOpenChange(!isOpen)}
        disabled={disabled}
        aria-label={label}
        title={label}
        aria-expanded={isOpen}
        className={[
          "relative flex h-10 w-10 items-center justify-center transition-colors",
          "hover:bg-contrast/10 hover:text-contrast disabled:cursor-not-allowed disabled:opacity-40",
          isOpen ? "bg-contrast/10 text-contrast" : "text-contrast/80",
          buttonClassName,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {icon}
        <span
          aria-hidden="true"
          className={[
            "absolute inset-x-2 bottom-0 h-0.5 origin-center bg-danger transition-transform duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)]",
            isOpen ? "scale-x-100" : "scale-x-0",
          ].join(" ")}
        />
      </button>

      {/*
        * Celular: painel fixo em largura total logo abaixo do cabeçalho
        * (ancorado no botão, ele vazava pela esquerda da tela) ou, com
        * mobilePlacement "sheet", no pé da tela. A partir de sm, abre preso
        * ao botão. Larguras de desktop vêm com prefixo sm: em
        * panelClassName (ex.: "sm:w-80").
        */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={panelRef}
            {...panelMotion}
            className={[
              "fixed z-50 flex flex-col",
              mobilePlacement === "sheet"
                ? "inset-x-0 bottom-0 max-h-[45dvh] border-t border-contrast/10 sm:bottom-auto sm:max-h-[calc(100dvh-6rem)] sm:border"
                : "inset-x-2 top-[calc(4rem+env(safe-area-inset-top)+0.5rem)] border border-contrast/10",
              "sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2",
              "bg-primary shadow-hard",
              panelClassName,
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div
              ref={scrollRef}
              className={[
                "min-h-0 flex-1 overflow-y-auto p-2 scrollbar-thin",
                mobilePlacement === "sheet" ? "pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:pb-2" : "",
              ].join(" ")}
            >
              <div>{children}</div>
            </div>

            {/*
              * Painel que rola (gaveta do celular): o fim some num degradê e
              * o botão leva ao resto, até chegar embaixo.
              */}
            {hasMoreBelow && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-linear-to-t from-primary from-40% to-transparent pb-[calc(0.25rem+env(safe-area-inset-bottom))] sm:pb-1">
                <button
                  type="button"
                  onClick={scrollToMore}
                  className="pointer-events-auto flex h-8 cursor-pointer items-center gap-1 px-3 text-xs text-contrast/80 transition-colors hover:text-contrast"
                >
                  Mais opções
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
