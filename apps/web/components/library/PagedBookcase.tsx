"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import Bookcase from "@/components/books/Bookcase";
import PageStepper from "@/components/library/PageStepper";
import { useLibrarySelection } from "@/components/library/selection/LibrarySelection";
import { buildLibraryHref, LIBRARY_SPINE_ROWS, parsePageParam, type LibraryParams } from "@rainbound/core/books/library";
import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";
import type { ShelfSummary } from "@rainbound/core/shelves/rules";

/*
 * Altura das fileiras da página enquanto mede (bookcase.css: 18 de respiro
 * em cima, cada fileira com a lombada mais alta e a tábua, e o vão entre
 * elas): a área fica reservada, com as tábuas vazias, e nada pula.
 */
const RESERVED_HEIGHT = 18 + LIBRARY_SPINE_ROWS * (236 + 12) + (LIBRARY_SPINE_ROWS - 1) * 44;

/*
 * Estante em lombadas paginada por fileiras: cada página tem
 * LIBRARY_SPINE_ROWS fileiras cheias, e quantos livros cabem depende da
 * largura da tela e das lombadas (só a última página pode ter a última
 * fileira incompleta). As fileiras saem de uma medição: uma caixa da
 * largura de cada lombada, escondida, na mesma largura e com as mesmas
 * classes da estante, e a altura de cada uma diz em que fileira caiu; a medição se
 * refaz quando a largura muda. A página fica em `?page=` (a URL da estante).
 */
export default function PagedBookcase({
  books,
  shelvesByBook,
  params,
}: {
  books: SpineBook[];
  shelvesByBook: Record<number, ShelfSummary[]>;
  /* Filtros atuais, mantidos nos links das páginas. */
  params: Omit<LibraryParams, "page">;
}) {
  const measureRef = useRef<HTMLUListElement>(null);
  /* Índice do primeiro livro de cada fileira; null até medir. */
  const [rowStarts, setRowStarts] = useState<number[] | null>(null);

  useLayoutEffect(() => {
    const list = measureRef.current;

    if (!list) return;

    const measure = () => {
      const slots = Array.from(list.children) as HTMLElement[];
      const starts: number[] = [];
      let lastTop: number | null = null;

      slots.forEach((slot, index) => {
        if (slot.offsetTop !== lastTop) {
          starts.push(index);
          lastTop = slot.offsetTop;
        }
      });

      setRowStarts((current) =>
        current && current.length === starts.length && current.every((value, i) => value === starts[i])
          ? current
          : starts,
      );
    };

    measure();

    let lastWidth = list.clientWidth;
    const observer = new ResizeObserver(() => {
      if (list.clientWidth === lastWidth) return;

      lastWidth = list.clientWidth;
      measure();
    });

    observer.observe(list);

    return () => observer.disconnect();
  }, [books]);

  const totalPages = rowStarts ? Math.max(1, Math.ceil(rowStarts.length / LIBRARY_SPINE_ROWS)) : 1;
  const page = Math.min(parsePageParam(useSearchParams().get("page") ?? undefined), totalPages);

  const shown = useMemo(() => {
    if (!rowStarts) return [];

    const from = rowStarts[(page - 1) * LIBRARY_SPINE_ROWS] ?? books.length;
    const to = rowStarts[page * LIBRARY_SPINE_ROWS] ?? books.length;

    return books.slice(from, to);
  }, [books, rowStarts, page]);

  /* "Marcar todos da página" da seleção em massa: só os desta página. */
  const selection = useLibrarySelection();
  const reportPageBooks = selection?.reportPageBooks;

  useEffect(() => {
    reportPageBooks?.(shown.map((book) => book.id));
  }, [shown, reportPageBooks]);

  useEffect(() => () => reportPageBooks?.(null), [reportPageBooks]);

  return (
    <div className="relative">
      {/*
        * Medição: invisível, sem foco e numa caixa de altura zero (não
        * aumenta a rolagem da página); a mesma largura da estante. Cada
        * lombada é só uma caixa vazia da largura dela: quem decide a quebra
        * da fileira é a largura, e assim a medição não desenha título,
        * fitas nem progresso de todos os livros.
        */}
      <div aria-hidden="true" inert className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
        <ul ref={measureRef} className="bookcase">
          {books.map((book) => (
            <li key={book.id} className="bookcase-slot">
              <span className="flex-none" style={{ width: getSpineLookForBook(book).width }} />
            </li>
          ))}
        </ul>
      </div>

      {rowStarts ? (
        <Bookcase key={page} books={shown} shelvesByBook={shelvesByBook} />
      ) : (
        <div aria-hidden="true" className="bookcase" style={{ height: RESERVED_HEIGHT }} />
      )}

      <PageStepper
        page={page}
        totalPages={totalPages}
        hrefFor={(target) => buildLibraryHref({ ...params, page: target })}
      />
    </div>
  );
}
