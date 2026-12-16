"use client";

import { useEffect, useState } from "react";

/* Espera depois do último redimensionamento antes de medir de novo (ms). */
const SETTLE_MS = 120;

/*
 * Tamanho de um elemento (largura e altura), medido na hora ao aparecer e,
 * depois, só quando o redimensionamento para. Os motores de PDF usam para
 * calcular o tamanho das páginas: medir a cada passo de um resize
 * redesenharia as páginas várias vezes (e cancelaria o pdf.js no meio).
 */
export function useAreaSize(element: HTMLElement | null) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!element) return;

    let timeoutId: number | undefined;

    const measure = () => {
      setSize((previous) =>
        previous.width === element.clientWidth && previous.height === element.clientHeight
          ? previous
          : { width: element.clientWidth, height: element.clientHeight },
      );
    };

    const observer = new ResizeObserver(() => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(measure, SETTLE_MS);
    });

    measure();
    observer.observe(element);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [element]);

  return size;
}
