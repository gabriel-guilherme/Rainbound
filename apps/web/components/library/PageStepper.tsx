import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { pageItems } from "@rainbound/core/books/library";

type PageStepperProps = {
  page: number;
  totalPages: number;
  hrefFor: (page: number) => string;
  label?: string;
  numbers?: boolean;
};

/*
 * Paginação da estante e dos volumes da série ("‹ 2 de 7 ›"; com `numbers`,
 * no computador, os números das páginas). Fica logo depois do conteúdo e, numa página
 * longa, gruda no pé da tela enquanto se rola (sticky): à mão sem descer até
 * o fim, sem ficar solta no meio de uma página curta. O painel do livro
 * escolhido e a barra da seleção (z-40) ficam por cima dela enquanto abertos.
 */
export default function PageStepper({
  page,
  totalPages,
  hrefFor,
  label = "Páginas da estante",
  numbers = false,
}: PageStepperProps) {
  if (totalPages <= 1) return null;

  const stepClass = "flex size-12 shrink-0 items-center justify-center transition-colors";
  const iconSize = 20;

  const step = (target: number, stepLabel: string, rel: "prev" | "next", primary: boolean) => {
    const icon =
      rel === "prev" ? (
        <ChevronLeft size={iconSize} aria-hidden="true" />
      ) : (
        <ChevronRight size={iconSize} aria-hidden="true" />
      );

    if (target < 1 || target > totalPages) {
      return (
        <span aria-disabled="true" className={`${stepClass} text-contrast/25`}>
          {icon}
        </span>
      );
    }

    return (
      <Link
        href={hrefFor(target)}
        rel={rel}
        aria-label={stepLabel}
        title={stepLabel}
        className={`${stepClass} ${
          primary
            ? "bg-contrast text-primary hover:bg-danger"
            : "text-contrast ring-2 ring-inset ring-contrast/20 hover:bg-contrast/10"
        }`}
      >
        {icon}
      </Link>
    );
  };

  return (
    <nav
      aria-label={label}
      className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 mx-auto mt-10 flex w-fit items-center gap-1 border border-contrast/15 bg-primary p-1 shadow-hard sm:bottom-6"
    >
      {step(page - 1, "Página anterior", "prev", false)}
      <span
        className={`min-w-18 text-center font-display text-[22px] font-extrabold uppercase tabular-nums text-contrast ${
          numbers ? "sm:hidden" : ""
        }`}
      >
        {page} <span className="text-contrast/45">de</span> {totalPages}
      </span>
      {numbers && (
        <ol className="hidden items-center gap-0.5 px-1 sm:flex">
          {pageItems(page, totalPages).map((item, index) =>
            item === "gap" ? (
              <li key={`gap-${index}`} aria-hidden="true" className="px-1 font-display text-xl text-contrast/35">
                …
              </li>
            ) : (
              <li key={item}>
                <Link
                  href={hrefFor(item)}
                  aria-label={`Página ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  className={`flex h-12 min-w-10 items-center justify-center px-2 font-display text-[22px] font-extrabold tabular-nums transition-colors ${
                    item === page ? "bg-contrast/15 text-contrast" : "text-contrast/60 hover:bg-contrast/10 hover:text-contrast"
                  }`}
                >
                  {item}
                </Link>
              </li>
            ),
          )}
        </ol>
      )}
      {step(page + 1, "Próxima página", "next", true)}
    </nav>
  );
}
