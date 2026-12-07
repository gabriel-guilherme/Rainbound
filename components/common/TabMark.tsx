"use client";

import { motion } from "motion/react";

/*
 * Marca da aba escolhida (fundo ou sublinhado) que desliza de uma aba para
 * a outra ao trocar (layoutId). Vai dentro da aba ativa, que precisa de
 * `relative`; a forma (posição, altura e cor) vem em `className`. `group`:
 * um por conjunto de abas na página.
 */
export default function TabMark({ group, className }: { group: string; className: string }) {
  return (
    <motion.span
      aria-hidden="true"
      layoutId={group}
      transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
      className={`absolute ${className}`}
    />
  );
}
