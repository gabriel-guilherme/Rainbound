import Image from "next/image";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import { type SpineBook } from "@rainbound/core/books/spine";
import { formatChapter, newChaptersLabel, WEEKDAY_LABELS } from "@rainbound/core/chapters/rules";

import BookQuickLink from "@/components/books/BookQuickLink";

import BookCardRow from "./parts/BookCardRow";
import BookLinkList from "./parts/BookLinkList";
import type { loadNewChaptersData } from "@rainbound/core/widgets/chapters";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";

/*
 * "Novos capítulos": obras acompanhadas por capítulos (mangá/webtoon) com
 * capítulos lançados depois do último lido, das mais atrasadas para as
 * menos, e embaixo as em dia que saem nos próximos dias. A contagem é a
 * mesma do selo da estante (`newChaptersCount`, via toSpineBook).
 */
export default async function NewChapters({ variant, look, owner, isOwner }: WidgetProps) {
  const { hasBooks, behind, upcoming, total } = await loadWidgetData<typeof loadNewChaptersData>("chapters", { variant, look, owner, isOwner });

  return (
    <WidgetCard title="Novos capítulos">
      {!hasBooks ? (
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
