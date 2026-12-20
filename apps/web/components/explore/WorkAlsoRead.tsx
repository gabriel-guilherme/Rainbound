import OverlayScroller from "@/components/common/OverlayScroller";
import type { AlsoReadItem } from "@rainbound/core/works/server/alsoRead";
import { itemKey } from "@rainbound/core/works/rules";

import ExploreCard from "./ExploreCard";

/* Páginas da obra e da série: o que mais aparece na estante de quem tem esta (fileira de cartões). */
export default function WorkAlsoRead({ items }: { items: AlsoReadItem[] }) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="tambem-leu" className="flex flex-col gap-3">
      <div>
        <h2 id="tambem-leu" className="title-shelf text-3xl text-contrast">
          Quem leu também leu
        </h2>
        <p className="text-xs text-contrast/65">O que mais aparece na estante de quem tem esta.</p>
      </div>

      <OverlayScroller className="-mx-1 flex gap-5 overflow-x-auto px-1 pb-2 pt-2">
        {items.map((item) => (
          <li key={itemKey(item)} className="w-36 shrink-0 sm:w-40">
            <ExploreCard
              item={{ ...item, readers: 0, average: null, raters: 0, trending: 0, wanting: 0, reading: 0, mine: null }}
              stat={`${item.shared} em comum`}
            />
          </li>
        ))}
      </OverlayScroller>
    </section>
  );
}
