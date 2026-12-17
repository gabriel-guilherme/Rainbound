"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Quanto tempo os botões ficam na tela depois de aparecer (ms). */
const SHOW_FOR = 3000;

/*
 * Modo imersivo do celular (tela cheia sem cabeçalho, rodapé e setas): os
 * botões que ficam por cima da leitura (sair da tela cheia, play da
 * rolagem automática) aparecem ao entrar e a cada toque na página, e
 * somem sozinhos; um toque com eles na tela esconde antes.
 */
export function useImmersiveControls() {
  const [isImmersive, setIsImmersive] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [controlsShown, setControlsShown] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  const stateRef = useRef({ isImmersive, controlsShown });

  useEffect(() => {
    stateRef.current = { isImmersive, controlsShown };
  });

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const showControls = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setControlsShown(true);
    timerRef.current = window.setTimeout(() => setControlsShown(false), SHOW_FOR);
  }, []);

  const enterImmersive = useCallback(() => {
    setIsImmersive(true);
    setHasEntered(true);
    showControls();
  }, [showControls]);

  const exitImmersive = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setIsImmersive(false);
    setControlsShown(false);
  }, []);

  /* Toque na página (não em botão ou link): mostra os botões ou os esconde. */
  const handleTap = useCallback(() => {
    const { isImmersive, controlsShown } = stateRef.current;

    if (!isImmersive) return;

    if (controlsShown) {
      window.clearTimeout(timerRef.current);
      setControlsShown(false);
    } else {
      showControls();
    }
  }, [showControls]);

  return {
    isImmersive,
    /* Classes de cabeçalho, rodapé e setas: no modo imersivo somem com fade e saem do layout. */
    chromeClassName: [
      "transition-[color,opacity,display] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] transition-discrete motion-reduce:transition-none",
      hasEntered ? "max-sm:starting:opacity-0" : "",
      isImmersive ? "max-sm:hidden max-sm:opacity-0" : "",
    ].join(" "),
    enterImmersive,
    exitImmersive,
    handleTap,
    /* Só no celular: o modo imersivo não existe a partir de sm. */
    controlsHidden: isImmersive && !controlsShown,
  };
}

/* Um clique conta como toque na página se não foi num controle. */
export function isPageTap(target: EventTarget | null) {
  return !(target as Element | null)?.closest?.("button, a, input, textarea, select, label, [role='button']");
}
