"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReactNode, useEffect, useRef } from "react";

import { attachSwipe } from "@/lib/swipe";

import type { ReadingDirection } from "./readerTypes";

type ReaderNavigationProps = {
  children?: ReactNode;
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled?: boolean;
  nextDisabled?: boolean;
  /* Modo imersivo do celular: esconde as setas (o gesto continua). */
  hideArrowsOnMobile?: boolean;
  direction?: ReadingDirection;
  vertical?: boolean;
};

export default function ReaderNavigation({
  children,
  onPrevious,
  onNext,
  previousDisabled = false,
  nextDisabled = false,
  hideArrowsOnMobile = false,
  direction = "ltr",
  vertical = false,
}: ReaderNavigationProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  /* Valores atuais lidos no fim do gesto, sem re-registrar listeners. */
  const swipeRef = useRef({ onPrevious, onNext, previousDisabled, nextDisabled, direction });

  useEffect(() => {
    swipeRef.current = { onPrevious, onNext, previousDisabled, nextDisabled, direction };
  });

  /*
   * Arrastar para o lado vira a página (PDF e CBZ). O EPUB fica num
   * iframe, que não repassa os toques; lá o gesto é registrado pelo
   * próprio motor.
   */
  useEffect(() => {
    const content = contentRef.current;

    if (!content || vertical) return;

    return attachSwipe(
      content,
      () => {
        const current = swipeRef.current;
        const previous = () => !current.previousDisabled && current.onPrevious();
        const next = () => !current.nextDisabled && current.onNext();

        return current.direction === "rtl"
          ? { onPrevious: next, onNext: previous }
          : { onPrevious: previous, onNext: next };
      },
      { scrollRoot: content },
    );
  }, [vertical]);

  if (vertical) {
    return (
      <div ref={contentRef} className="h-full min-h-0 w-full overflow-hidden">
        {children}
      </div>
    );
  }

  const arrowClassName = [
    "flex w-7 shrink-0 cursor-pointer items-center justify-center self-stretch p-0 text-contrast/40 transition-colors hover:text-contrast disabled:pointer-events-none disabled:opacity-0 sm:w-auto sm:p-2",
    hideArrowsOnMobile ? "max-sm:hidden" : "",
  ].join(" ");

  const isRtl = direction === "rtl";

  const left = isRtl
    ? { onClick: onNext, disabled: nextDisabled, label: "Próxima página" }
    : { onClick: onPrevious, disabled: previousDisabled, label: "Página anterior" };
  const right = isRtl
    ? { onClick: onPrevious, disabled: previousDisabled, label: "Página anterior" }
    : { onClick: onNext, disabled: nextDisabled, label: "Próxima página" };

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-between">
      <button
        type="button"
        onClick={left.onClick}
        disabled={left.disabled}
        className={arrowClassName}
        aria-label={left.label}
      >
        <ChevronLeft strokeWidth={1.5} className="size-6 sm:size-10 md:size-12" />
      </button>

      <div
        ref={contentRef}
        className="h-full min-h-0 min-w-0 flex-1 overflow-hidden"
      >
        {children}
      </div>

      <button
        type="button"
        onClick={right.onClick}
        disabled={right.disabled}
        className={arrowClassName}
        aria-label={right.label}
      >
        <ChevronRight strokeWidth={1.5} className="size-6 sm:size-10 md:size-12" />
      </button>
    </div>
  );
}
