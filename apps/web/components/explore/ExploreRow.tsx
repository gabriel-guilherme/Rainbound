import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";

import OverlayScroller from "@/components/common/OverlayScroller";
import RevealOnView from "@/components/common/RevealOnView";
import { EXPLORE_LISTS, listStat, type ExploreList } from "@rainbound/core/works/rules";
import { showcaseSectionId } from "@rainbound/core/works/params";
import { itemKey } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";

import ExploreCard from "./ExploreCard";

/*
 * Fileira da vitrine do Explorar: título da lista, cartões lado a lado e o
 * "Ver tudo". Os cartões entram em sequência ao carregar ou, nas fileiras
 * mais abaixo, ao chegar na tela (RevealOnView).
 */
export default function ExploreRow({ list, items, href }: { list: ExploreList; items: ExploreItem[]; href: string }) {
  const info = EXPLORE_LISTS[list];

  return (
    <section
      id={showcaseSectionId(list)}
      aria-labelledby={`lista-${list}`}
      data-tour="explore-row"
      className="flex scroll-mt-28 flex-col gap-3 sm:scroll-mt-32"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`lista-${list}`} className="title-shelf text-3xl text-contrast">
            {info.title}
          </h2>
          <p className="text-xs text-contrast/65">{info.hint}</p>
        </div>

        <Link
          href={href}
          aria-label={`Ver tudo de ${info.title}`}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 text-sm text-interaction transition-colors hover:text-contrast max-sm:min-w-9 max-sm:justify-center"
        >
          <span className="max-sm:hidden">Ver tudo</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      <RevealOnView>
        <OverlayScroller className="-mx-1 flex gap-5 overflow-x-auto px-1 pb-2 pt-2">
          {items.map((item, index) => (
            <li
              key={itemKey(item)}
              className="reveal-item shelf-item-in w-36 shrink-0 sm:w-40"
              style={{ "--i": Math.min(index, 24) } as CSSProperties}
            >
              <ExploreCard item={item} stat={listStat(list, item)} />
            </li>
          ))}
        </OverlayScroller>
      </RevealOnView>
    </section>
  );
}
