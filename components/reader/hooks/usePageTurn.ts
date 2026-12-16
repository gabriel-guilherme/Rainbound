"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import type {
  PageInfo,
  ReaderController,
  ReadingDirection,
  TurnDirection,
} from "../readerTypes";

/* Durações (ms) e validade do pedido: sem mudança nesse tempo, a área volta ao lugar. */
const OUT_DURATION = 140;
const IN_DURATION = 220;
const TURN_TIMEOUT = 1500;
const EASE_OUT_OF_VIEW = "cubic-bezier(0.4, 0, 1, 1)";
const EASE_INTO_VIEW = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/* A página sai para a esquerda? (avançar no ltr; voltar no rtl). */
function exitsLeft(turn: TurnDirection, reading: ReadingDirection) {
  return (turn === "next") === (reading === "ltr");
}

/*
 * Virar página empurrando: a atual sai, o motor troca e a nova entra quando
 * ele avisa a posição (onPageChange). Os motores só desenham a página atual
 * (EPUB em iframe, PDF em canvas), por isso as duas etapas não são juntas.
 *
 * `turnPage` não muda entre renderizações (lê tudo por refs): ele vai
 * para o motor, que recarregaria o livro se a função mudasse.
 */
export function usePageTurn(
  controllerRef: RefObject<ReaderController | null>,
  pageInfo: PageInfo,
  direction: ReadingDirection,
  /* Rolagens (webtoon, EPUB/PDF/CBZ em rolagem): a "virada" rola, sem animação. */
  animate = true,
) {
  const pageRef = useRef<HTMLDivElement>(null);
  /* Virada esperando a página nova para entrar. */
  const pendingTurnRef = useRef<{ direction: TurnDirection; time: number } | null>(null);
  /* Saída em andamento (o pedido ao motor só vai no fim dela). */
  const leavingRef = useRef<Animation | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  const stateRef = useRef({ pageInfo, direction, animate });

  useEffect(() => {
    stateRef.current = { pageInfo, direction, animate };
  });

  const reset = useCallback(() => {
    window.clearTimeout(timeoutRef.current);
    leavingRef.current = null;
    pendingTurnRef.current = null;
    pageRef.current?.getAnimations().forEach((animation) => animation.cancel());
  }, []);

  const turnPage = useCallback(
    (turn: TurnDirection) => {
      const { pageInfo, direction, animate } = stateRef.current;

      if (turn === "next" ? pageInfo.atEnd : pageInfo.atStart) return;

      const request = () => {
        if (turn === "next") controllerRef.current?.next();
        else controllerRef.current?.previous();
      };

      const element = pageRef.current;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!animate || !element || reduced) {
        request();
        return;
      }

      /* Virada no meio de outra: corta a saída e troca já (a nova página ainda entra). */
      if (leavingRef.current || pendingTurnRef.current) {
        reset();
        pendingTurnRef.current = { direction: turn, time: Date.now() };
        request();
        return;
      }

      const offset = exitsLeft(turn, direction) ? "-100%" : "100%";
      const leaving = element.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${offset})` }],
        { duration: OUT_DURATION, easing: EASE_OUT_OF_VIEW, fill: "forwards" },
      );

      leavingRef.current = leaving;

      leaving.onfinish = () => {
        if (leavingRef.current !== leaving) return;

        leavingRef.current = null;
        pendingTurnRef.current = { direction: turn, time: Date.now() };
        request();

        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = window.setTimeout(reset, TURN_TIMEOUT);
      };
    },
    [controllerRef, reset],
  );

  useEffect(() => {
    const pending = pendingTurnRef.current;
    const element = pageRef.current;

    if (!pending || !element) return;

    window.clearTimeout(timeoutRef.current);
    pendingTurnRef.current = null;
    element.getAnimations().forEach((animation) => animation.cancel());

    if (!animate || Date.now() - pending.time > TURN_TIMEOUT) return;

    const offset = exitsLeft(pending.direction, direction) ? "100%" : "-100%";

    element.animate([{ transform: `translateX(${offset})` }, { transform: "translateX(0)" }], {
      duration: IN_DURATION,
      easing: EASE_INTO_VIEW,
    });
  }, [pageInfo, direction, animate]);

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  const goToPrevious = useCallback(() => turnPage("previous"), [turnPage]);
  const goToNext = useCallback(() => turnPage("next"), [turnPage]);

  /* Saltos (seletor de página, sumário, marcadores) não animam. */
  const cancelTurn = reset;

  return { pageRef, turnPage, goToPrevious, goToNext, cancelTurn };
}
