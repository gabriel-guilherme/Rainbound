import Link from "next/link";
import { ArrowRight } from "lucide-react";

import OverlayScroller from "@/components/common/OverlayScroller";
import { EXPLORE_LISTS, listStat, type ExploreList } from "@/lib/works/rules";
import { showcaseSectionId } from "@/lib/works/params";
import { itemKey } from "@/lib/works/rules";
import type { ExploreItem } from "@/lib/works/server";

import ExploreCard from "./ExploreCard";

/* Fileira da vitrine do Explorar: título da lista, cartões lado a lado e o "Ver tudo". */
export default function ExploreRow({ list, items, href }: { list: ExploreList; items: ExploreItem[]; href: string }) {
  const info = EXPLORE_LISTS[list];

  return (
    <section
      id={showcaseSectionId(list)}
      aria-labelledby={`lista-${list}`}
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

      <OverlayScroller className="-mx-1 flex gap-5 overflow-x-auto px-1 pb-2 pt-2">
        {items.map((item) => (
          <li key={itemKey(item)} className="w-36 shrink-0 sm:w-40">
            <ExploreCard item={item} stat={listStat(list, item)} />
          </li>
        ))}
      </OverlayScroller>
    </section>
  );
}
