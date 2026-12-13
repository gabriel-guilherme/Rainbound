"use client";

import { ArrowDown } from "lucide-react";
import type { MouseEvent } from "react";

export type SectionJump = { id: string; label: string };

/*
 * Atalhos para as seções da vitrine do Explorar ("Ir para"). Rola até a
 * seção (suave, menos com "reduzir movimento") e põe o #id na URL. As
 * seções têm scroll-margin para o título não ficar sob a navbar fixa.
 */
export default function SectionJumpNav({ sections }: { sections: SectionJump[] }) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const target = document.getElementById(id);

    if (!target) return;

    event.preventDefault();

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  }

  return (
    <nav aria-label="Ir para a seção" data-tour="explore-jump" className="scrollbar-none flex items-center gap-1 overflow-x-auto">
      <span className="mr-2 shrink-0 text-[0.65rem] uppercase tracking-[0.2em] text-contrast/60">Ir para</span>
      {sections.map((section) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          onClick={(event) => handleClick(event, section.id)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap px-2 text-sm text-contrast/75 transition-colors hover:text-interaction"
        >
          {section.label}
          <ArrowDown size={14} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}
