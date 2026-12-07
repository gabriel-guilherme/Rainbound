import Link from "next/link";
import type { ReactNode } from "react";

import TabMark from "./TabMark";
import { TAB_MARK_CLASS, tabClass, type TabSurface } from "./tabStyles";

export type PageTab = {
  /* Chave da aba (única na lista). */
  id: string;
  label: ReactNode;
  href: string;
  active: boolean;
};

/*
 * Abas que trocam de página pela URL (`?aba=`): Pessoas, Explorar e as
 * listas de seguidores do perfil. `replace` não empilha histórico (no
 * modal, "voltar" fecha em vez de voltar de aba).
 */
export default function PageTabs({
  label,
  tabs,
  replace = false,
  surface = "page",
}: {
  /* Nome da navegação para leitores de tela ("Seções de pessoas"). */
  label: string;
  tabs: PageTab[];
  replace?: boolean;
  surface?: TabSurface;
}) {
  return (
    <nav aria-label={label} className="flex gap-1">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          replace={replace}
          scroll={false}
          aria-current={tab.active ? "page" : undefined}
          className={tabClass(tab.active, surface)}
        >
          {tab.active && <TabMark group={`page-tabs-${label}`} className={TAB_MARK_CLASS} />}
          <span className="relative">{tab.label}</span>
        </Link>
      ))}
    </nav>
  );
}
