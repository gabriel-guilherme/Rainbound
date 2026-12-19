import Image from "next/image";
import Link from "next/link";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { EXPLORE_LISTS, listStat, itemHref, type ExploreList } from "@rainbound/core/works/rules";
import { itemKey } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";

/* Ranking da lateral (Mais lidas, Em alta): posição, capa pequena, nome e o número que ordena. */
export default function RankingList({
  list,
  items,
  emptyText,
}: {
  list: ExploreList;
  items: ExploreItem[];
  emptyText: string;
}) {
  const info = EXPLORE_LISTS[list];

  return (
    <section aria-labelledby={`ranking-${list}`} className="flex min-w-0 flex-col gap-3 bg-primary p-4 sm:p-5">
      <div>
        <h2 id={`ranking-${list}`} className="title-shelf text-2xl text-contrast">
          {info.title}
        </h2>
        <p className="text-xs text-contrast/65">{info.hint}</p>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-sm text-contrast/65">{emptyText}</p>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {items.map((item, index) => (
            <li key={itemKey(item)} className="flex items-center gap-3">
              <span className="w-5 shrink-0 text-right font-display text-xl font-extrabold text-contrast/65">
                {index + 1}
              </span>
              <div className="relative aspect-[7/10] w-8 shrink-0">
                <Image src={item.coverUrl || DEFAULT_COVER} alt="" fill sizes="32px" className="object-cover" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={itemHref(item)} className="truncate text-sm font-semibold text-contrast hover:underline">
                  {item.title}
                </Link>
                <span className="text-xs text-contrast/75">{listStat(list, item)}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
