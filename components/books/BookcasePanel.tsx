"use client";

import { X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Painel preso embaixo da tela com o livro escolhido na estante
 * (Bookcase), para o resumo aparecer onde se está olhando, mesmo com a
 * estante longa. Não é modal: a estante continua usável atrás (tocar em
 * outra lombada troca o livro). No celular ocupa a largura toda, colado
 * embaixo; do sm para cima, flutua centralizado. Fecha pelo X ou pelo
 * Esc. Um espaço com a altura do painel fica no fim da estante, para ele
 * não cobrir a última prateleira. Sobe ao abrir e desce ao fechar (a
 * Bookcase o põe num AnimatePresence).
 */
export default function BookcasePanel({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }

    window.addEventListener("keydown", handleKey);

    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    const panel = panelRef.current;

    if (!panel) return;

    const observer = new ResizeObserver(() => setHeight(panel.offsetHeight));
    observer.observe(panel);

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div aria-hidden="true" style={{ height }} />

      <motion.div
        ref={panelRef}
        role="region"
        aria-label={label}
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        className="fixed inset-x-0 bottom-0 z-40 sm:px-6 sm:pb-6"
      >
        <div className="mx-auto flex max-h-[70dvh] max-w-4xl flex-col border-t border-contrast/15 bg-primary pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_0_rgb(0_0_0/0.35)] sm:max-h-[65dvh] sm:border-t-0 sm:pb-0 sm:shadow-hard-lg sm:ring-1 sm:ring-contrast/10">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-contrast/10 py-1.5 pl-4 pr-1.5 sm:pl-5">
            <span className="text-[11px] uppercase tracking-widest text-contrast/50">Livro escolhido</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="cursor-pointer p-2 text-contrast/60 transition-colors hover:text-danger"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 overflow-y-auto overflow-x-hidden scrollbar-thin">{children}</div>
        </div>
      </motion.div>
    </>
  );
}
