import type { ReactNode } from "react";

import { MAX_RATING } from "@/lib/books/labels";
import { formatCreators } from "@/lib/books/creators";
import { visibleBooks } from "@/lib/books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "@/lib/books/spine";
import type { WidgetLook, WidgetVariant } from "@/lib/dashboardLayout";
import { prisma } from "@/lib/services/prisma";

import BookQuickLink from "@/components/books/BookQuickLink";
import StarRating from "@/components/books/StarRating";

import BookStack from "./parts/BookStack";
import CoverThumb from "./parts/CoverThumb";
import SpineShelf from "./parts/SpineShelf";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

type RatedBook = SpineBook & { rating: number };

/*
 * "Favoritos": os livros com as notas mais altas (empate: o terminado
 * por último) e, embaixo, como as estrelas se dividem. Duas versões
 * (`look`): capas com as estrelas, ou lombadas (prateleira larga, pilha
 * deitada lado a lado) com a nota.
 */
export default async function Favorites({ variant, look, owner, isOwner }: WidgetProps) {
  const where = { userId: owner.id, rating: { not: null }, ...visibleBooks(isOwner) };

  const [books, groups] = await Promise.all([
    prisma.book.findMany({
      where,
      orderBy: [{ rating: "desc" }, { finishedAt: { sort: "desc", nulls: "last" } }, { updatedAt: "desc" }],
      take: variant === "wide" ? 30 : 20,
      include: spineBookInclude,
    }),
    prisma.book.groupBy({ by: ["rating"], where, _count: { _all: true } }),
  ]);

  const favorites: RatedBook[] = books.map((book) => ({ ...toSpineBook(book), rating: book.rating ?? 0 }));
  const counts = Array.from({ length: MAX_RATING }, (_, index) => {
    const stars = MAX_RATING - index;

    return { stars, count: groups.find((group) => group.rating === stars)?._count._all ?? 0 };
  });

  return (
    <WidgetCard title="Favoritos">
      {favorites.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhum livro avaliado ainda.</p>
      ) : (
        <>
          {CONTENT[look][variant]({ books: favorites, isOwner })}
          <StarCounts counts={counts} />
        </>
      )}
    </WidgetCard>
  );
}

type ContentProps = { books: RatedBook[]; isOwner: boolean };

const CONTENT: Record<WidgetLook, Record<WidgetVariant, (props: ContentProps) => ReactNode>> = {
  cover: { wide: CoverRow, tall: CoverList },
  spine: { wide: SpineRow, tall: SpineStack },
};

function starsLabel(rating: number) {
  return `${rating} de ${MAX_RATING} estrelas`;
}

function CoverRow({ books, isOwner }: ContentProps) {
  return (
    <ul className={`${HORIZONTAL_SCROLL} gap-4`}>
      {books.map((book) => (
        <li key={book.id} className="w-24 shrink-0">
          <BookQuickLink bookId={book.id} isOwner={isOwner} className="group block">
            <CoverThumb
              coverUrl={book.coverUrl}
              width={96}
              className="shadow-[0_10px_16px_-10px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1"
            />
            <span className="mt-2 block truncate text-sm font-medium group-hover:text-danger">{book.title}</span>
            <StarRating value={book.rating} label={starsLabel(book.rating)} />
          </BookQuickLink>
        </li>
      ))}
    </ul>
  );
}

function CoverList({ books, isOwner }: ContentProps) {
  return (
    <ul className={`${VERTICAL_SCROLL} flex flex-col`}>
      {books.map((book) => (
        <li key={book.id} className="border-t border-contrast/10 first:border-t-0">
          <BookQuickLink
            bookId={book.id}
            isOwner={isOwner}
            className="group grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 py-2.5"
          >
            <CoverThumb coverUrl={book.coverUrl} width={36} />
            <span className="min-w-0">
              <span className="block truncate font-medium group-hover:text-danger">{book.title}</span>
              <span className="block truncate text-xs text-contrast/55">
                {formatCreators(book.creator) || "Autor desconhecido"}
              </span>
            </span>
            <StarRating value={book.rating} label={starsLabel(book.rating)} />
          </BookQuickLink>
        </li>
      ))}
    </ul>
  );
}

function SpineRow({ books, isOwner }: ContentProps) {
  return (
    <SpineShelf
      isOwner={isOwner}
      label="Livros com as notas mais altas"
      items={books.map((book) => ({ book, caption: `★ ${book.rating}` }))}
    />
  );
}

function SpineStack({ books, isOwner }: ContentProps) {
  return (
    <div className={VERTICAL_SCROLL}>
      <BookStack
        isOwner={isOwner}
        items={books.map((book) => ({
          book,
          detail: <span aria-label={starsLabel(book.rating)}>{"★".repeat(book.rating)}</span>,
        }))}
      />
    </div>
  );
}

/* Quantos livros com cada nota: uma barrinha por estrela, de 5 a 1. */
function StarCounts({ counts }: { counts: { stars: number; count: number }[] }) {
  const max = Math.max(1, ...counts.map((item) => item.count));

  return (
    <dl className="mt-auto flex items-end gap-2 border-t border-contrast/10 pt-3" aria-label="Livros por nota">
      {counts.map((item) => (
        <div key={item.stars} className="flex flex-1 flex-col gap-1">
          <div aria-hidden="true" className="flex h-8 items-end bg-darkest/40">
            <span className="block w-full bg-danger/70" style={{ height: `${(item.count / max) * 100}%` }} />
          </div>
          <dt className="text-center text-[11px] text-contrast/55">{item.stars}★</dt>
          <dd className="text-center text-xs tabular-nums">{item.count}</dd>
        </div>
      ))}
    </dl>
  );
}
