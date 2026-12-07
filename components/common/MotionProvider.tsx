"use client";

import { MotionConfig } from "motion/react";

/*
 * Configuração das animações do motion no site todo: com "reduzir
 * movimento" ligado no sistema, deslocamentos e layout viram troca na hora
 * (opacidade continua). As animações em CSS seguem a regra do globals.css.
 */
export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
