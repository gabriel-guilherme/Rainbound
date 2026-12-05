"use client";

import { useLayoutEffect, type RefObject } from "react";

/* Folga mínima entre o painel e a borda da tela. */
const MARGIN = 8;

/*
 * Menus e painéis que abrem presos a um botão (`absolute`, `left-0` ou
 * `right-0`): no celular, com o botão perto de uma borda, eles vazavam
 * para fora da tela. Ao abrir (e ao redimensionar), mede o painel e o
 * desloca para o lado o quanto for preciso para caber. Mexe direto no
 * estilo (`translate`), sem estado: não re-renderiza quem usa.
 */
export function useKeepInViewport(ref: RefObject<HTMLElement | null>, isOpen: boolean) {
  useLayoutEffect(() => {
    const panel = ref.current;

    if (!isOpen || !panel) return;

    function place() {
      if (!panel) return;

      panel.style.translate = "";

      const rect = panel.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      let shift = 0;

      if (rect.right > width - MARGIN) shift = width - MARGIN - rect.right;
      if (rect.left + shift < MARGIN) shift = MARGIN - rect.left;

      panel.style.translate = shift ? `${Math.round(shift)}px 0` : "";
    }

    place();
    window.addEventListener("resize", place);

    return () => window.removeEventListener("resize", place);
  }, [ref, isOpen]);
}
