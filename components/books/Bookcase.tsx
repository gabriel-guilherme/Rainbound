"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import BookSpine from "@/components/books/BookSpine";
import { getSpineLookForBook, type SpineBook } from "@/lib/books/spine";
import type { ShelfSummary } from "@/lib/shelves/rules";

import BookcasePanel from "./BookcasePanel";
import SelectedBookSummary from "./SelectedBookSummary";

type BookcaseProps = {
  books: SpineBook[];
  /*
   * Guarda a seleção em `?livro=`. Desligado na visão por prateleiras, onde
   * o mesmo livro aparece em várias estantes da página.
   */
  remember?: boolean;
  singleRow?: boolean;
  shelvesByBook?: Record<number, ShelfSummary[]>;
};

/*
 * Estante com lombadas. Clicar numa lombada a puxa para fora e mostra o
 * resumo do livro (SelectedBookSummary), com os atalhos para ler e
 * editar: na estante inteira, num painel preso embaixo da tela
 * (BookcasePanel), para não ficar longe da lombada quando há muitas
 * prateleiras; numa fileira só (visão por prateleiras), logo abaixo dela.
 */
export default function Bookcase({
  books,
  remember = true,
  singleRow = false,
  shelvesByBook,
}: BookcaseProps) {
  /*
   * Abre com o último livro selecionado, guardado em `?livro=`; sem ele,
   * ou se o livro não está nesta página, nada vem selecionado. Lido no
   * navegador (não na página do servidor): ao voltar, o Next reaproveita a
   * página do cache, renderizada antes de o `?livro=` existir.
   */
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    if (!remember) return null;

    const remembered = searchParams.get("livro");

    return books.find((book) => String(book.id) === remembered)?.id ?? null;
  });

  /* Livro recém-desmarcado, que deve descer mesmo com o mouse em cima. */
  const [releasedId, setReleasedId] = useState<number | null>(null);

  const selected = books.find((book) => book.id === selectedId) ?? null;

  /*
   * Grava a seleção em `?livro=` (sem nova navegação), para voltar da
   * página do livro (ou recarregar) com o mesmo livro selecionado.
   */
  function rememberSelection(bookId: number | null) {
    if (!remember) return;

    const url = new URL(window.location.href);

    if (bookId === null) {
      url.searchParams.delete("livro");
    } else {
      url.searchParams.set("livro", String(bookId));
    }

    window.history.replaceState(null, "", url);
  }

  function toggle(bookId: number) {
    if (selectedId === bookId) {
      setSelectedId(null);
      setReleasedId(bookId);
      rememberSelection(null);
    } else {
      setSelectedId(bookId);
      setReleasedId(null);
      rememberSelection(bookId);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ul
        className={singleRow ? "bookcase bookcase-row" : "bookcase"}
        aria-label="Estante"
      >
        {books.map((book) => (
          <li key={book.id} className="bookcase-slot">
            <BookSpine
              book={book}
              look={getSpineLookForBook(book)}
              selected={book.id === selectedId}
              released={book.id === releasedId}
              onSelect={() => toggle(book.id)}
              onPointerLeave={() =>
                setReleasedId((current) =>
                  current === book.id ? null : current,
                )
              }
            />
          </li>
        ))}
      </ul>

      {selected && singleRow ? (
        <SelectedBookSummary book={selected} shelves={shelvesByBook?.[selected.id] ?? []} />
      ) : selected ? (
        <BookcasePanel label={`Livro selecionado: ${selected.title}`} onClose={() => toggle(selected.id)}>
          <SelectedBookSummary key={selected.id} book={selected} shelves={shelvesByBook?.[selected.id] ?? []} />
        </BookcasePanel>
      ) : (
        !singleRow && (
          <p className="text-sm text-contrast/50">
            Clique numa lombada para ver o livro.
          </p>
        )
      )}
    </div>
  );
}
