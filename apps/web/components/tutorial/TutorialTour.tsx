"use client";

import { motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

import type { Tutorial, TutorialStep } from "@rainbound/core/tutorials/rules";

import { findTourTarget, isInFixedLayer } from "./tourTarget";

/* Folga do destaque em volta do elemento e da caixa até ele e até a borda da tela. */
const HIGHLIGHT_PADDING = 6;
const POPOVER_GAP = 14;
const SCREEN_MARGIN = 12;

type Box = { top: number; left: number; width: number; height: number };
type Point = { top: number; left: number };
type Layout = { box: Box | null; popover: Point | null };

function sameLayout(a: Layout, b: Layout) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/* Embaixo do destaque se cabe, senão em cima, senão no pé da tela; centrada nele, dentro da tela. */
function popoverPosition(target: Box | null, width: number, height: number): Point {
  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;

  if (!target) {
    return { top: (screenHeight - height) / 2, left: (screenWidth - width) / 2 };
  }

  const left = Math.min(
    Math.max(target.left + target.width / 2 - width / 2, SCREEN_MARGIN),
    screenWidth - width - SCREEN_MARGIN,
  );
  const below = target.top + target.height + POPOVER_GAP;
  const above = target.top - POPOVER_GAP - height;

  if (below + height <= screenHeight - SCREEN_MARGIN) return { top: below, left };
  if (above >= SCREEN_MARGIN) return { top: above, left };

  return { top: screenHeight - height - SCREEN_MARGIN, left };
}

/*
 * Tutorial guiado aberto (TutorialHost decide quando): escurece a tela,
 * destaca o elemento do passo e mostra a explicação com Voltar, Próximo e
 * Pular. Os passos sem o elemento na tela ficam de fora. Um <dialog>
 * modal: prende o foco e Esc pula. Setas do teclado andam entre os passos.
 */
export default function TutorialTour({
  tutorial,
  onFinish,
}: {
  tutorial: Tutorial;
  onFinish: () => void;
}) {
  const [steps] = useState<TutorialStep[]>(() =>
    tutorial.steps.filter((step) => findTourTarget(step.target) !== null),
  );
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState<Layout>({ box: null, popover: null });
  const { box, popover: position } = layout;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const textId = useId();

  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!step) return;

    const element = findTourTarget(step.target);

    if (element) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior = reduced ? "auto" : "smooth";

      if (isInFixedLayer(element)) window.scrollTo({ top: 0, behavior });
      else element.scrollIntoView({ block: "center", inline: "nearest", behavior });
    }

    nextRef.current?.focus({ preventScroll: true });

    /* A cada quadro: onde está o elemento e onde cabe a caixa (só muda o estado se mexeu). */
    function track() {
      const current = element?.isConnected ? element : findTourTarget(step.target);
      const rect = current?.getBoundingClientRect();
      const nextBox =
        rect && rect.width > 0
          ? {
              top: rect.top - HIGHLIGHT_PADDING,
              left: rect.left - HIGHLIGHT_PADDING,
              width: rect.width + HIGHLIGHT_PADDING * 2,
              height: rect.height + HIGHLIGHT_PADDING * 2,
            }
          : null;
      const popover = popoverRef.current;
      const next = {
        box: nextBox,
        popover: popover ? popoverPosition(nextBox, popover.offsetWidth, popover.offsetHeight) : null,
      };

      setLayout((previous) => (sameLayout(previous, next) ? previous : next));
      frame = requestAnimationFrame(track);
    }

    let frame = requestAnimationFrame(track);

    return () => cancelAnimationFrame(frame);
  }, [step]);

  function go(next: number) {
    if (next < 0) return;
    if (next >= steps.length) onFinish();
    else setIndex(next);
  }

  if (!step) {
    /* Nenhum passo com o elemento na tela: some sem abrir. */
    return <FinishNow onFinish={onFinish} />;
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={textId}
      data-tutorial
      onCancel={(event) => {
        event.preventDefault();
        onFinish();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1);
        if (event.key === "ArrowLeft") go(index - 1);
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 text-contrast backdrop:bg-transparent"
    >
      {/* Véu com o recorte do destaque (a sombra enorme escurece o resto). */}
      {box ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed ring-2 ring-danger shadow-[0_0_0_9999px_rgb(0_0_0/0.7)]"
          style={box}
        />
      ) : (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-black/70" />
      )}

      <motion.div
        key={index}
        ref={popoverRef}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
        /* Até medir, fora da tela (escondida, o foco não chegaria no Próximo). */
        style={position ?? { top: -9999, left: 0 }}
        className="fixed flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-3 bg-primary p-5 shadow-hard-lg"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs eyebrow text-contrast/55">{tutorial.label}</p>
          <p className="text-xs tabular-nums text-contrast/55">
            {index + 1} de {steps.length}
          </p>
        </div>

        <h2 id={titleId} className="title-shelf text-3xl leading-none">
          {step.title}
        </h2>
        <p id={textId} className="text-sm leading-relaxed text-contrast/80">
          {step.text}
        </p>

        <div aria-hidden="true" className="flex gap-1">
          {steps.map((item, position) => (
            <span
              key={item.target}
              className={`h-1 flex-1 ${position <= index ? "bg-danger" : "bg-contrast/15"}`}
            />
          ))}
        </div>

        <div className="mt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onFinish}
            className="cursor-pointer px-1 py-2 text-sm text-contrast/65 underline-offset-4 transition-colors hover:text-contrast hover:underline"
          >
            Pular
          </button>

          <div className="flex gap-2">
            {index > 0 && (
              <button type="button" onClick={() => go(index - 1)} className="btn-shelf btn-outline">
                Voltar
              </button>
            )}
            <button
              ref={nextRef}
              type="button"
              onClick={() => go(index + 1)}
              className="btn-shelf bg-danger text-primary hover:bg-contrast"
            >
              {isLast ? "Concluir" : "Próximo"}
            </button>
          </div>
        </div>
      </motion.div>
    </dialog>
  );
}

function FinishNow({ onFinish }: { onFinish: () => void }) {
  useEffect(() => {
    onFinish();
  }, [onFinish]);

  return null;
}
