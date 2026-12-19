import Link from "next/link";
import type { CSSProperties } from "react";

import BookSpine from "@/components/books/BookSpine";
import { formatCreators } from "@rainbound/core/books/creators";
import { typeLabel } from "@rainbound/core/books/labels";
import { getSpineLookForBook } from "@rainbound/core/books/spine";
import type { SeriesSummary as SeriesShelfItem } from "@rainbound/contracts/resources";

const CARD_STEP_MS = 70;

/*
 * Uma série na estante (prateleira de séries, na visão geral e aberta): o
 * tipo, o nome, o autor, quanto leu (barra) e as lombadas dos volumes;
 * clicar abre a página da série. Ao aparecer, o cartão desce em sequência
 * (`index`), as lombadas descem até a tábua e a barra enche (.shelf-item-in,
 * .bar-grow). `spineLimit`: quantas lombadas antes do "+N".
 */
export default function SeriesCard({
  item,
  index,
  spineLimit = 30,
}: {
  item: SeriesShelfItem;
  index: number;
  spineLimit?: number;
}) {
  const base = item.totalVolumes ?? item.volumes.length;
  const cardDelay = Math.min(index, 12) * CARD_STEP_MS;
  const readPercent = base ? Math.round((item.read / base) * 100) : 0;
  const readingPercent = base ? Math.round((item.reading / base) * 100) : 0;

  return (
    <Link
      href={`/library/series/${item.id}`}
      className="group flex h-full flex-wrap items-end gap-x-8 gap-y-4 bg-primary px-5 py-5 transition-colors hover:bg-primary/80"
    >
      <div className="flex w-full flex-col gap-2 sm:w-72">
        <p className="text-[11px] uppercase tracking-widest text-contrast/60">{typeLabel[item.type]}</p>
        <h3 className="title-shelf break-words text-3xl text-contrast group-hover:text-interaction">{item.name}</h3>
        <p className="text-sm text-contrast/70">{formatCreators(item.creator) || "Autor desconhecido"}</p>
        <p className="mt-1 text-sm">
          <strong className="tabular-nums">{item.read}</strong> de {base} lidos
          {!item.totalVolumes && <span className="text-contrast/60"> · em andamento</span>}
        </p>
        <div aria-hidden="true" className="flex h-1.5 bg-darkest">
          <span className="flex w-full bar-grow" style={{ animationDelay: `${cardDelay + 150}ms` }}>
            <span className="bg-status-read" style={{ width: `${readPercent}%` }} />
            <span className="bg-status-reading" style={{ width: `${readingPercent}%` }} />
          </span>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="scrollbar-none flex min-w-0 flex-1 items-end gap-[3px] overflow-hidden card-plank pt-4 [zoom:0.6]"
      >
        {item.volumes.slice(0, spineLimit).map((book, spineIndex) => (
          <span
            key={book.id}
            className="flex shrink-0 shelf-item-in"
            style={{ "--d": `${cardDelay + 100}ms`, "--i": Math.min(spineIndex, 24) } as CSSProperties}
          >
            <BookSpine book={book} look={getSpineLookForBook(book)} />
          </span>
        ))}
        {item.volumes.length > spineLimit && (
          <span className="shrink-0 self-center px-3 text-2xl text-contrast/70">
            +{item.volumes.length - spineLimit}
          </span>
        )}
      </div>
    </Link>
  );
}

export function seriesCardDelay(index: number) {
  return `${Math.min(index, 12) * CARD_STEP_MS}ms`;
}
