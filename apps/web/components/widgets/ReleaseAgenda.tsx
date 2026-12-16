import { type SpineBook } from "@rainbound/core/books/spine";
import { newChaptersLabel } from "@rainbound/core/chapters/rules";

import BookQuickLink from "@/components/books/BookQuickLink";

import CoverThumb from "./parts/CoverThumb";
import SpineGroups from "./parts/SpineGroups";
import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadReleaseAgendaData } from "@rainbound/core/widgets/agenda";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Agenda da semana": mangás e webtoons acompanhados por capítulos, em
 * lançamento e com dia da semana marcado, separados pelo dia em que sai
 * capítulo, começando por hoje (no fuso do dono). Os com capítulos por
 * ler levam o "+N". Duas versões (`look`): capas com o título, ou
 * lombadas de cada dia. No perfil, só os livros não privados.
 */
export default async function ReleaseAgenda({ variant, look, owner, isOwner }: WidgetProps) {
  const { hasBooks, days, withBooks } = await loadWidgetData<typeof loadReleaseAgendaData>("agenda", { variant, look, owner, isOwner });

  return (
    <WidgetCard title="Agenda da semana">
      {!hasBooks ? (
        <p className="text-sm text-contrast/60">
          Nenhum mangá ou webtoon em lançamento com dia da semana marcado. Marque o dia na página da obra.
        </p>
      ) : look === "spine" ? (
        <SpineGroups
          isOwner={isOwner}
          layout={variant === "wide" ? "row" : "stack"}
          groups={withBooks.map((day) => ({
            key: String(day.weekday),
            label: day.label,
            detail: `${day.books.length} ${day.books.length === 1 ? "obra" : "obras"}`,
            color: day.isToday ? "var(--color-danger)" : undefined,
            books: day.books,
          }))}
        />
      ) : variant === "wide" ? (
        <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {days.map((day) => (
            <li
              key={day.weekday}
              className={`flex min-w-0 flex-col gap-2 p-2 ${day.isToday ? "bg-darkest/70 ring-1 ring-danger/50" : "bg-darkest/30"}`}
            >
              <span className={`text-xs uppercase tracking-widest ${day.isToday ? "text-danger" : "text-contrast/55"}`}>
                {day.label}
              </span>
              {day.books.length === 0 ? (
                <span className="text-xs text-contrast/30">—</span>
              ) : (
                <ul className={`${VERTICAL_SCROLL} flex max-h-60 flex-col gap-1.5`}>
                  {day.books.map((book) => (
                    <li key={book.id}>
                      <AgendaBook book={book} isOwner={isOwner} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <ol className={`${VERTICAL_SCROLL} flex flex-col`}>
          {withBooks.map((day) => (
            <li key={day.weekday} className="flex flex-col gap-1.5 border-t border-contrast/10 py-2.5 first:border-t-0">
              <span className={`text-xs uppercase tracking-widest ${day.isToday ? "text-danger" : "text-contrast/55"}`}>
                {day.label}
              </span>
              <ul className="flex flex-col gap-1.5">
                {day.books.map((book) => (
                  <li key={book.id}>
                    <AgendaBook book={book} isOwner={isOwner} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  );
}

function AgendaBook({ book, isOwner }: { book: SpineBook; isOwner: boolean }) {
  return (
    <BookQuickLink
      bookId={book.id}
      isOwner={isOwner}
      className="group grid w-full grid-cols-[24px_minmax(0,1fr)] items-center gap-2"
    >
      <CoverThumb coverUrl={book.coverUrl} width={24} />
      <span className="min-w-0">
        <span className="block truncate text-sm group-hover:text-danger">{book.title}</span>
        {book.newChapters > 0 && (
          <span className="block text-[11px] text-danger">{newChaptersLabel(book.newChapters)}</span>
        )}
      </span>
    </BookQuickLink>
  );
}
