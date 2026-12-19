import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { EXPLORE_LISTS, listStat, itemHref } from "@rainbound/core/works/rules";
import { itemKey } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";
import { formatCreators } from "@rainbound/core/books/creators";

/*
 * Degraus do pódio: 2º à esquerda, 1º no meio (mais alto), 3º à direita.
 * As capas acompanham a largura da coluna (no celular a coluna tem ~100px).
 * `delay`: os degraus sobem em ordem, do 3º ao 1º (.podium-step).
 */
const PODIUM = [
  { place: 2, index: 1, cover: "w-[82%] max-w-32", step: "h-14 sm:h-20", medal: "text-spine-sand", delay: 120 },
  { place: 1, index: 0, cover: "w-full max-w-40", step: "h-20 sm:h-28", medal: "text-danger", delay: 240 },
  { place: 3, index: 2, cover: "w-[70%] max-w-28", step: "h-10 sm:h-14", medal: "text-interaction", delay: 0 },
];

/* "Mais bem avaliadas" dos rankings: os três primeiros num pódio e o resto em lista. */
export default function RankingPodium({ items, emptyText }: { items: ExploreItem[]; emptyText: string }) {
  const info = EXPLORE_LISTS["bem-avaliadas"];
  const rest = items.slice(3);

  return (
    <section aria-labelledby="ranking-top" className="flex flex-col bg-primary p-4 sm:p-7">
      <h2 id="ranking-top" className="title-shelf text-3xl text-contrast sm:text-4xl">
        {info.title}
      </h2>
      <p className="text-xs text-contrast/65">{info.hint}</p>

      {items.length === 0 ? (
        <p className="py-10 text-sm text-contrast/65">{emptyText}</p>
      ) : (
        <>
          <ol className="mt-6 grid grid-cols-3 items-end gap-2 sm:mt-7 sm:gap-4">
            {PODIUM.map((spot) => {
              const item = items[spot.index];

              return (
                <li
                  key={spot.place}
                  className="flex min-w-0 flex-col items-center gap-1.5 sm:gap-2"
                  style={{ "--d": `${spot.delay}ms` } as CSSProperties}
                >
                  {item && (
                    <>
                      <Link
                        href={itemHref(item)}
                        aria-label={`${spot.place}º lugar: ${item.title}`}
                        className={`podium-top relative aspect-[7/10] ${spot.cover}`}
                      >
                        <Image
                          src={item.coverUrl || DEFAULT_COVER}
                          alt=""
                          fill
                          sizes="160px"
                          loading="eager"
                          className="object-cover shadow-[0_18px_26px_-12px_rgb(0_0_0/0.9)]"
                        />
                      </Link>
                      <p className="podium-top line-clamp-2 text-center text-xs font-semibold leading-snug text-contrast sm:text-sm">
                        {item.title}
                      </p>
                      <p className="podium-top text-center text-[0.7rem] leading-tight text-contrast/75 sm:text-xs">
                        {listStat("bem-avaliadas", item)}
                      </p>
                    </>
                  )}
                  <div className={`podium-step flex w-full justify-center bg-secondary pt-2 ${spot.step}`}>
                    <span className={`font-display text-3xl font-extrabold leading-none sm:text-4xl ${spot.medal}`}>
                      {spot.place}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          {rest.length > 0 && (
            <ol start={4} className="mt-6 flex flex-col">
              {rest.map((item, index) => (
                <li key={itemKey(item)} className="flex items-center gap-3 border-t border-contrast/10 py-2.5">
                  <span className="w-6 shrink-0 text-right font-display text-2xl font-extrabold text-contrast/65 sm:w-7">
                    {index + 4}
                  </span>
                  <div className="relative aspect-[7/10] w-8 shrink-0">
                    <Image src={item.coverUrl || DEFAULT_COVER} alt="" fill sizes="32px" className="object-cover" />
                  </div>
                  {/* Celular: o número vai para baixo do nome, em vez de espremer o nome. */}
                  <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                    <Link href={itemHref(item)} className="min-w-0 flex-1 truncate text-sm font-semibold text-contrast hover:underline">
                      {item.title}
                      {item.creator && <span className="font-normal text-contrast/65"> · {formatCreators(item.creator)}</span>}
                    </Link>
                    <span className="shrink-0 text-xs text-contrast/80">{listStat("bem-avaliadas", item)}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
