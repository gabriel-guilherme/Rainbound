import type { ReactNode } from "react";

import type { WidgetLook, WidgetVariant } from "@rainbound/core/dashboardLayout";
import type { loadNearlyData } from "@rainbound/core/widgets/nearly";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";
import { type SpineBook } from "@rainbound/core/books/spine";

import BookCardRow from "./parts/BookCardRow";
import BookLinkList from "./parts/BookLinkList";
import BookStack from "./parts/BookStack";
import ContinueActions from "./parts/ContinueActions";
import FeaturedBook from "./parts/FeaturedBook";
import FeaturedBookHeading from "./parts/FeaturedBookHeading";
import SpineShelf from "./parts/SpineShelf";
import { clampProgress, remainingLabel } from "./parts/bookItem";
import WidgetCard from "./WidgetCard";

const NEARLY_FROM_PERCENT = 70;

const EYEBROW = "Mais perto do fim";

/*
 * "Quase lá": livros em leitura acima de 70%, do mais perto do fim para
 * o mais longe. Duas versões (`look`, escolhida no editor):
 * - cover: cartões com capa (larga) ou destaque com capa (lado a lado);
 * - spine: prateleira de lombadas (larga) ou pilha deitada (lado a lado).
 */
export default async function Nearly({ variant, look, owner, isOwner }: WidgetProps) {
  const { nearly } = await loadWidgetData<typeof loadNearlyData>("nearly", { variant, look, owner, isOwner });

  return (
    <WidgetCard
      title="Quase lá"
      action={isOwner ? { href: "/library?status=READING", label: "Ver todos" } : undefined}
    >
      {nearly.length === 0 ? (
        <p className="text-sm text-contrast/60">
          Nenhum livro em leitura passou de {NEARLY_FROM_PERCENT}% ainda.
        </p>
      ) : (
        CONTENT[look][variant]({ books: nearly, isOwner })
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: SpineBook[]; isOwner: boolean };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverCard },
  spine: { wide: SpineRow, tall: SpineStack },
};

function CoverRow({ books, isOwner }: ContentProps) {
  return (
    <BookCardRow
      isOwner={isOwner}
      items={books.map((book) => ({
        book,
        progress: clampProgress(book),
        detail: `${clampProgress(book)}% · ${remainingLabel(book)}`,
      }))}
    />
  );
}

function CoverCard({ books, isOwner }: ContentProps) {
  const [first, ...rest] = books;
  const progress = clampProgress(first);

  return (
    <div className="flex flex-col gap-5">
      <FeaturedBook book={first} eyebrow={EYEBROW} isOwner={isOwner}>
        <div className="mt-1 flex flex-col gap-1.5">
          <p className="text-sm">{remainingLabel(first)}</p>
          <span aria-hidden="true" className="block h-0.5 bg-contrast/15">
            <span className="block h-full bg-danger bar-grow" style={{ width: `${progress}%` }} />
          </span>
        </div>
      </FeaturedBook>

      {isOwner && <ContinueActions book={first} label="Terminar" />}

      <BookLinkList
        isOwner={isOwner}
        label="Depois"
        items={rest.slice(0, 3).map((book) => ({
          id: book.id,
          title: book.title,
          meta: `${clampProgress(book)}%`,
        }))}
      />
    </div>
  );
}

function SpineRow({ books, isOwner }: ContentProps) {
  const [first] = books;

  return (
    <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-[minmax(0,1fr)_16rem]">
      <SpineShelf
        isOwner={isOwner}
        label="Livros quase no fim"
        items={books.map((book) => ({
          book,
          caption: `${clampProgress(book)}%`,
        }))}
      />

      <div className="flex flex-col gap-3">
        <FeaturedBookHeading
          eyebrow={EYEBROW}
          title={first.title}
          subtitle={remainingLabel(first)}
        />
        {isOwner && <ContinueActions book={first} label="Terminar" />}
      </div>
    </div>
  );
}

function SpineStack({ books, isOwner }: ContentProps) {
  return (
    <BookStack
      isOwner={isOwner}
      items={books.map((book) => ({
        book,
        progress: clampProgress(book),
        detail: remainingLabel(book),
      }))}
    />
  );
}
