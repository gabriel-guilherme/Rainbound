import Link from "next/link";
import type { ReactNode } from "react";

import TabMark from "@/components/common/TabMark";
import { TAB_MARK_CLASS, tabClass } from "@/components/common/tabStyles";
import type { ShelfTab } from "@rainbound/core/shelves/groups";

/*
 * Abas da estante (Todas, as de tipo e Séries, na ordem salva): trocar só
 * troca o que vem embaixo, sem sair da estante nem voltar ao topo. No
 * celular, rolam de lado (até a borda da tela, com o texto da primeira
 * alinhado ao resto da página) e a ativa ganha um traço embaixo. `aside`: o que
 * fica na ponta direita da linha (lombadas/capas, no computador).
 */
export default function ShelfTabs({ tabs, aside }: { tabs: ShelfTab[]; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 border-b border-contrast/10 pb-2.5 max-sm:-mx-4 max-sm:mb-2 max-sm:pb-0">
      <nav
        aria-label="Partes da estante"
        data-tour="library-tabs"
        className="scrollbar-none flex min-w-0 gap-1 overflow-x-auto max-sm:pr-4 max-sm:pl-1.5"
      >
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={tab.href}
            scroll={false}
            aria-current={tab.active ? "page" : undefined}
            className={`${tabClass(tab.active)} shrink-0 whitespace-nowrap max-sm:px-2.5 max-sm:py-2.5 max-sm:text-[17px] ${
              tab.active ? "max-sm:bg-transparent max-sm:text-contrast" : ""
            }`}
          >
            {tab.active && (
              <TabMark
                group="library-shelf-tabs"
                className={`${TAB_MARK_CLASS} max-sm:top-auto max-sm:h-[3px] max-sm:bg-danger`}
              />
            )}
            <span className="relative flex items-center gap-2">
              {tab.label}
              {tab.count !== null && (
                <span className="font-sans text-xs font-normal tabular-nums opacity-60">{tab.count}</span>
              )}
            </span>
          </Link>
        ))}
      </nav>

      {aside && <div className="shrink-0 max-sm:hidden">{aside}</div>}
    </div>
  );
}
