import { type YearInReading } from "@rainbound/core/reading/stats";
import type { WidgetVariant } from "@rainbound/core/dashboardLayout";

import BookQuickLink from "@/components/books/BookQuickLink";

import CoverThumb from "./parts/CoverThumb";
import SpineShelf from "./parts/SpineShelf";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadYearData } from "@rainbound/core/widgets/year";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

const MONTH_INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MONTH_NAMES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const numberFormatter = new Intl.NumberFormat("pt-BR");

/*
 * "Ano em leitura": livros terminados no ano (no fuso do dono), uma barra
 * por mês, as páginas e o tempo médio para terminar. Embaixo, os livros
 * do ano: capas (`look` cover) ou lombadas (spine).
 */
export default async function YearWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const { year } = await loadWidgetData<typeof loadYearData>("year", { variant, look, owner, isOwner });

  const total = year.books.length;
  const books = year.books.slice(0, 60);

  return (
    <WidgetCard title={`${year.year} em leitura`}>
      <Numbers year={year} variant={variant} />
      <MonthBars year={year} />

      {total > 0 &&
        (look === "spine" ? (
          <SpineShelf isOwner={isOwner} label={`Livros terminados em ${year.year}`} items={books.map((book) => ({ book }))} />
        ) : (
          <ul
            aria-label={`Livros terminados em ${year.year}`}
            className={variant === "wide" ? `${HORIZONTAL_SCROLL} gap-2` : `${VERTICAL_SCROLL} grid max-h-48 grid-cols-6 gap-1.5`}
          >
            {books.map((book) => (
              <li key={book.id} className={variant === "wide" ? "shrink-0" : ""}>
                <BookQuickLink bookId={book.id} isOwner={isOwner} aria-label={book.title} className="block transition-transform hover:-translate-y-0.5">
                  <CoverThumb coverUrl={book.coverUrl} width={variant === "wide" ? 56 : undefined} />
                </BookQuickLink>
              </li>
            ))}
          </ul>
        ))}
    </WidgetCard>
  );
}

function Numbers({ year, variant }: { year: YearInReading; variant: WidgetVariant }) {
  const total = year.books.length;
  const items = [
    { label: total === 1 ? "livro lido" : "livros lidos", value: numberFormatter.format(total) },
    { label: "páginas", value: year.pages ? numberFormatter.format(year.pages) : "–" },
    {
      label: year.averageDays === 1 ? "dia, em média, para terminar" : "dias, em média, para terminar",
      value: year.averageDays === null ? "–" : numberFormatter.format(year.averageDays),
    },
  ];

  return (
    <dl className={`flex flex-wrap tabular-nums ${variant === "wide" ? "gap-x-8 gap-y-3" : "gap-x-6 gap-y-2"}`}>
      {items.map((item) => (
        <div key={item.label} className="flex items-baseline gap-2">
          <dt className="order-2 text-xs text-contrast/55">{item.label}</dt>
          <dd className="title-shelf text-3xl">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* Uma barra por mês; os que ainda não chegaram ficam apagados. */
function MonthBars({ year }: { year: YearInReading }) {
  const max = Math.max(1, ...year.months);

  return (
    <ol className="flex items-end gap-1.5" aria-label="Livros terminados por mês">
      {year.months.map((count, month) => {
        const isFuture = month > year.currentMonth;

        return (
          <li
            key={month}
            aria-label={`${MONTH_NAMES[month]}: ${count} ${count === 1 ? "livro" : "livros"}`}
            className={`flex flex-1 flex-col items-center gap-1 ${isFuture ? "opacity-35" : ""}`}
          >
            <span aria-hidden="true" className="text-[11px] tabular-nums text-contrast/60">
              {count > 0 ? count : ""}
            </span>
            <span aria-hidden="true" className="flex h-12 w-full items-end bg-darkest/40">
              <span
                className={`block w-full ${month === year.currentMonth ? "bg-danger" : "bg-status-read"}`}
                style={{ height: `${(count / max) * 100}%` }}
              />
            </span>
            <span aria-hidden="true" className="text-[11px] text-contrast/55">
              {MONTH_INITIALS[month]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
