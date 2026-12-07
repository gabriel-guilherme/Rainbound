"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef } from "react";

/*
 * Número que conta até o valor quando aparece na tela e, depois, de um
 * valor ao outro quando muda (ex.: minutos de hoje subindo enquanto se lê).
 * Só o texto muda (motion value), sem renderizar o React a cada quadro.
 * Leitores de tela leem o valor final (sr-only). Com "reduzir movimento",
 * aparece direto. `format`: como escrever (ex.: formatDuration).
 */
export default function AnimatedNumber({
  value,
  format = String,
  className,
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const text = useTransform(count, (latest) => format(Math.round(latest)));

  useEffect(() => {
    if (!inView) return;

    if (reduceMotion) {
      count.set(value);
      return;
    }

    const controls = animate(count, value, { duration: 0.9, ease: [0.2, 0.8, 0.2, 1] });

    return () => controls.stop();
  }, [inView, value, reduceMotion, count]);

  return (
    <span className={className}>
      <span className="sr-only">{format(value)}</span>
      <motion.span ref={ref} aria-hidden="true" className="tabular-nums">
        {text}
      </motion.span>
    </span>
  );
}
