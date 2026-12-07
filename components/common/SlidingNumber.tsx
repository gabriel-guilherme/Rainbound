"use client";

import { AnimatePresence, motion, type Variants } from "motion/react";
import { useState } from "react";

const variants: Variants = {
  enter: (direction: number) => ({ y: direction > 0 ? "100%" : "-100%", opacity: 0 }),
  center: { y: 0, opacity: 1 },
  exit: (direction: number) => ({ y: direction > 0 ? "-100%" : "100%", opacity: 0 }),
};

/*
 * Número que troca deslizando (curtidas, seguidores): ao subir, o novo
 * entra por baixo e o antigo sai por cima; ao descer, o contrário. Para
 * mudanças pequenas (±1); para contar até um valor, AnimatedNumber. Ao
 * aparecer, fica parado.
 */
export default function SlidingNumber({ value, className = "" }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value);
  const [direction, setDirection] = useState(1);

  if (value !== shown) {
    setDirection(value > shown ? 1 : -1);
    setShown(value);
  }

  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
