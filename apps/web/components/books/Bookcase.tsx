"use client";

import { AnimatePresence, motion, type Transition, type Variants } from "motion/react";
import { useSearchParams } from "next/navigation";
import { useState, type CSSProperties } from "react";

import BookSpine from "@/components/books/BookSpine";
import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";
import type { ShelfSummary } from "@rainbound/core/shelves/rules";

import { useLibrarySelection } from "@/components/library/selection/LibrarySelection";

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

const SLIDE: Transition = { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] };

const SWAP_DELAY = "140ms";

function filterKeyOf(params: URLSearchParams) {
  const kept = new URLSearchParams(params);

  kept.delete("livro");
  kept.delete("view");

  return kept.toString();
}

const SWAP: Variants = {
  enter: (direction: number) => ({ x: direction * 28, opacity: 0 }),
  center: { x: 0, opacity: 1, transition: { duration: 0.18, ease: "easeOut" } },
  exit: (direction: number) => ({ x: direction * -28, opacity: 0, transition: { duration: 0.12, ease: "easeIn" } }),
};

/*
 * Estante com lombadas. Clicar numa lombada a puxa para fora e mostra o
 * resumo do livro (SelectedBookSummary), com os atalhos para ler e
 * editar: na estante inteira, num painel preso embaixo da tela
 * (BookcasePanel), para não ficar longe da lombada quando há muitas
 * prateleiras; numa fileira só (visão por prateleiras), logo abaixo dela.
 *
 * Movimento: as lombadas descem até a tábua em sequência ao aparecer
 * (CSS, .shelf-item-in, antes mesmo do JavaScript). Ao trocar de filtro,
 * busca ou ordem, é uma leva nova: as lombadas antigas descem e somem e as
 * do resultado descem do alto em sequência, como na primeira vez (a key
 * leva os filtros da URL; AnimatePresence cuida da saída). Com "reduzir
 * movimento", tudo troca na hora (MotionProvider e a regra de app/styles/base.css).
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
  const [direction, setDirection] = useState(1);

  /*
   * Leva atual: muda com os filtros da URL. Depois da primeira troca, cada
   * leva nova espera a antiga descer (SWAP_DELAY).
   */
  const filterKey = filterKeyOf(searchParams);
  const [shownKey, setShownKey] = useState(filterKey);
  const [swapped, setSwapped] = useState(false);

  if (filterKey !== shownKey) {
    setShownKey(filterKey);
    setSwapped(true);
  }

  const bulk = useLibrarySelection();
  const bulkActive = Boolean(bulk?.active);

  const selected = bulkActive ? null : (books.find((book) => book.id === selectedId) ?? null);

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
    if (bulk?.active) {
      bulk.toggle("book", bookId);
      return;
    }

    if (selectedId === bookId) {
      setSelectedId(null);
      setReleasedId(bookId);
      rememberSelection(null);
    } else {
      const from = books.findIndex((book) => book.id === selectedId);
      const to = books.findIndex((book) => book.id === bookId);

      setDirection(from === -1 || to >= from ? 1 : -1);
      setSelectedId(bookId);
      setReleasedId(null);
      rememberSelection(bookId);
    }
  }

  const summary = selected && (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <motion.div
        key={selected.id}
        custom={direction}
        variants={SWAP}
        initial="enter"
        animate="center"
        exit="exit"
      >
        <SelectedBookSummary book={selected} shelves={shelvesByBook?.[selected.id] ?? []} />
      </motion.div>
    </AnimatePresence>
  );

  return (
    <div className="flex flex-col gap-6">
      {/* layoutScroll: na fileira que rola de lado, as posições contam a rolagem. */}
      <motion.ul
        layoutScroll={singleRow}
        className={singleRow ? "bookcase bookcase-row" : "bookcase"}
        aria-label="Estante"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {books.map((book, index) => (
            <motion.li
              key={`${filterKey}:${book.id}`}
              layout="position"
              transition={SLIDE}
              exit={{ opacity: 0, y: 24, transition: { duration: 0.18, ease: "easeIn" } }}
              className="bookcase-slot shelf-item-in"
              style={{ "--i": Math.min(index, 24), "--d": swapped ? SWAP_DELAY : "0ms" } as CSSProperties}
            >
              <BookSpine
                book={book}
                look={getSpineLookForBook(book)}
                selected={bulk?.active ? bulk.isSelected("book", book.id) : book.id === selectedId}
                released={book.id === releasedId}
                onSelect={() => toggle(book.id)}
                onPointerLeave={() =>
                  setReleasedId((current) =>
                    current === book.id ? null : current,
                  )
                }
              />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {singleRow ? (
        /* Abaixo da fileira: abre e fecha pela altura. */
        <AnimatePresence initial={false}>
          {selected && (
            <motion.div
              key="summary"
              initial={{ height: 0, opacity: 0, overflow: "hidden" }}
              animate={{ height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } }}
              exit={{ height: 0, opacity: 0, overflow: "hidden" }}
              transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
            >
              {summary}
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        <>
          <AnimatePresence initial={false}>
            {selected && (
              <BookcasePanel
                key="panel"
                label={`Livro selecionado: ${selected.title}`}
                onClose={() => toggle(selected.id)}
              >
                {summary}
              </BookcasePanel>
            )}
          </AnimatePresence>

          {!selected && !bulkActive && (
            <p className="text-sm text-contrast/50">
              Clique numa lombada para ver o livro.
            </p>
          )}
        </>
      )}
    </div>
  );
}
