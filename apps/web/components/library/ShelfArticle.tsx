"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";

import { ShelfCollapseContext } from "./shelfCollapse";

/*
 * Uma prateleira da visão por prateleiras (ShelfSections): o cabeçalho e,
 * aberta, o conteúdo (lombadas ou capas). Minimizar fecha pela altura na
 * hora (a seta muda o estado aqui, ShelfCollapseContext) e a arrumação
 * salva chega depois. Ao subir ou descer, a prateleira desliza para o
 * lugar novo (layout).
 */
export default function ShelfArticle({
  collapsed: savedCollapsed,
  header,
  children,
}: {
  collapsed: boolean;
  header: ReactNode;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(savedCollapsed);
  const [saved, setSaved] = useState(savedCollapsed);

  if (savedCollapsed !== saved) {
    setSaved(savedCollapsed);
    setCollapsed(savedCollapsed);
  }

  return (
    <ShelfCollapseContext.Provider value={{ collapsed, setCollapsed }}>
      <motion.article
        layout="position"
        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        className={`flex flex-col ${collapsed ? "mb-5" : "mb-11"}`}
      >
        <div
          className={`flex items-center gap-3 ${
            collapsed ? "border-b border-contrast/10 pb-2" : "mb-1"
          }`}
        >
          {header}
        </div>

        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0, overflow: "hidden" }}
              animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
              exit={{ height: 0, opacity: 0, overflow: "hidden" }}
              transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.article>
    </ShelfCollapseContext.Provider>
  );
}
