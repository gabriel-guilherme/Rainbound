import Image from "next/image";

import { ContentType, ReleaseStatus } from "@/generated/prisma/enums";
import { DEFAULT_COVER } from "@/lib/books/labels";
import { visibleBooks } from "@/lib/books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "@/lib/books/spine";
import { formatChapter, newChaptersLabel, WEEKDAY_LABELS } from "@/lib/chapters/rules";
import { prisma } from "@/lib/services/prisma";

import BookQuickLink from "@/components/books/BookQuickLink";

import BookCardRow from "./parts/BookCardRow";
import BookLinkList from "./parts/BookLinkList";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";

const MAX_BOOKS = 40;

/*
 * "Novos capítulos": obras acompanhadas por capítulos (mangá/webtoon) com
 * capítulos lançados depois do último lido, das mais atrasadas para as
 * menos, e embaixo as em dia que saem nos próximos dias. A contagem é a
 * mesma do selo da estante (`newChaptersCount`, via toSpineBook).
 */
export default async function NewChapters({ variant, owner, isOwner }: WidgetProps) {
  const books = await prisma.book.findMany({
    where: {
      userId: owner.id,
      ...visibleBooks(isOwner),
      byChapters: true,
      seriesId: null,
      type: { in: [ContentType.MANGA, ContentType.WEBTOON] },
    },
    orderBy: { updatedAt: "desc" },
    take: MAX_BOOKS,
    include: spineBookInclude,
  });

  const behind = books
    .map((book) => ({ book: toSpineBook(book) }))
    .filter(({ book }) => book.newChapters > 0)
    .sort((a, b) => b.book.newChapters - a.book.newChapters)
    .slice(0, variant === "wide" ? 12 : 5);

  const today = new Date().getUTCDay();
  const upcoming = books
    .filter((book) => book.releaseStatus === ReleaseStatus.ONGOING && book.releaseWeekday !== null)
    .filter((book) => toSpineBook(book).newChapters === 0)
    .map((book) => ({ book, inDays: ((book.releaseWeekday as number) - today + 7) % 7 || 7 }))
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 3);

  const total = behind.reduce((sum, { book }) => sum + book.newChapters, 0);

  return (
    <WidgetCard title="Novos capítulos">
      {books.length === 0 ? (
        <p className="text-sm text-contrast/60">
          Nenhum mangá ou webtoon acompanhado por capítulos. Escolha &quot;Acompanhar por:
          Capítulos&quot; no cadastro ou na aba Detalhes.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {behind.length === 0 ? (
            <p className="text-sm text-contrast/60">Você está em dia com tudo.</p>
          ) : (
            <>
              <p className="text-xs text-contrast/50">
                {total === 1 ? "1 capítulo para ler" : `${total} capítulos para ler`}
              </p>

              {variant === "wide" ? (
                <BookCardRow
                  isOwner={isOwner}
                  items={behind.map(({ book }) => ({ book, detail: detailFor(book) }))}
                />
              ) : (
                <ul className="flex flex-col gap-1">
                  {behind.map(({ book }) => (
                    <li key={book.id}>
                      <BookQuickLink
                        bookId={book.id}
                        isOwner={isOwner}
                        className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3 bg-darkest/40 p-2 transition-colors hover:bg-secondary"
                      >
                        <span className="relative aspect-[7/10] w-full">
                          <Image
                            src={book.coverUrl ?? DEFAULT_COVER}
                            alt=""
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-sm text-contrast">{book.title}</span>
                          <span className="text-xs text-contrast/50">
                            leu o {formatChapter(book.chapter ?? 0)}
                          </span>
                        </span>
                        <span className="bg-danger px-2 py-0.5 text-xs font-bold text-primary">
                          +{book.newChapters}
                        </span>
                      </BookQuickLink>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          <BookLinkList
            label="Saem nos próximos dias"
            isOwner={isOwner}
            items={upcoming.map(({ book, inDays }) => ({
              id: book.id,
              title: book.title,
              meta: inDays === 1 ? "amanhã" : WEEKDAY_LABELS[book.releaseWeekday as number].toLowerCase(),
            }))}
          />
        </div>
      )}
    </WidgetCard>
  );
}

function detailFor(book: SpineBook) {
  return `${newChaptersLabel(book.newChapters)} · leu o ${formatChapter(book.chapter ?? 0)}`;
}
