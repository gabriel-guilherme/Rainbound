"use client";

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState, useTransition } from "react";

import { replaceBatchVolume } from "@/app/(main)/library/series/batchActions";
import { addBooksToSeries, listMySeriesCandidates } from "@/app/(main)/library/series/bookActions";
import { fieldClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import Modal, { ModalFooter } from "@/components/common/Modal";
import { formatVolumeNumber, normalizeForMatch } from "@/lib/series/rules";
import type { SeriesCandidate } from "@/lib/series/server";

import ShelfCandidateRow from "./ShelfCandidateRow";
import useShelfPicks from "./useShelfPicks";

type AddFromShelfDialogProps = {
  seriesId: number;
  seriesName: string;
  taken: number[];
  slot?: number;
  /* Na edição em sequência do lote: o livro escolhido toma o lugar deste volume. */
  replace?: { bookId: number; from: number; to: number };
  /* Cadastro de volumes novos; sem ele, o botão não aparece. */
  addHref?: string;
  onClose: () => void;
};

/*
 * Põe na série livros que a pessoa já tem na estante (fora de série).
 * Os que parecem ser da série (nome no título ou mesmo autor) vêm
 * primeiro, com o volume sugerido pelo título.
 */
export default function AddFromShelfDialog({
  seriesId,
  seriesName,
  taken,
  slot,
  replace,
  addHref,
  onClose,
}: AddFromShelfDialogProps) {
  const [books, setBooks] = useState<SeriesCandidate[] | null>(null);
  const [query, setQuery] = useState("");
  const { chosen, toggle, setVolume, problemFor, hasProblem } = useShelfPicks(taken, slot);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    listMySeriesCandidates(seriesId)
      .then(setBooks)
      .catch(() => setBooks([]));
  }, [seriesId]);

  const visible = useMemo(() => {
    const words = normalizeForMatch(query);

    if (!books || !words) return books ?? [];

    return books.filter((book) => normalizeForMatch(`${book.title} ${book.creator ?? ""}`).includes(words));
  }, [books, query]);

  function save() {
    setError("");

    startTransition(async () => {
      const [picked] = [...chosen.keys()];
      /* Na sequência do lote, a action redireciona para o próximo volume. */
      const result = replace
        ? await replaceBatchVolume({ ...replace, seriesId }, picked)
        : await addBooksToSeries(
            seriesId,
            [...chosen].map(([bookId, volume]) => ({ bookId, volume })),
          );

      if (result.error) {
        setError(result.error);
        return;
      }

      onClose();
    });
  }

  /* Para um espaço, os que têm esse número no título vêm no topo. */
  const likely = visible
    .filter((book) => book.match < 2)
    .sort((a, b) => Number(b.guess === slot) - Number(a.guess === slot));
  const others = visible.filter((book) => book.match === 2);

  function renderBook(book: SeriesCandidate) {
    const volume = chosen.get(book.id);

    return (
      <ShelfCandidateRow
        key={book.id}
        book={book}
        volume={volume}
        single={slot !== undefined}
        problem={volume === undefined ? null : problemFor(book.id, volume)}
        onToggle={() => {
          setError("");
          toggle(book);
        }}
        onVolumeChange={(value) => setVolume(book.id, value)}
      />
    );
  }

  const count = chosen.size;
  const title = slot !== undefined ? `Volume ${formatVolumeNumber(slot)}` : "Adicionar volumes";

  return (
    <Modal
      title={title}
      description={
        replace
          ? `Escolha um livro que você já tem para ficar no lugar deste volume de ${seriesName}.`
          : slot !== undefined
            ? `Escolha um livro que você já tem para este espaço de ${seriesName}.`
            : `Marque os livros da estante que são de ${seriesName}, ou cadastre volumes novos.`
      }
      size="md"
      onClose={onClose}
    >
      <div className="flex flex-col gap-3 border-b border-contrast/10 px-5 py-3">
        <label className="relative block">
          <span className="sr-only">Buscar na estante</span>
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-contrast/50" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por título ou autor"
            className={`${fieldClass} pl-9`}
          />
        </label>
        {addHref && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-contrast/60">Já tem na estante? Escolha abaixo.</p>
            <Link
              href={addHref}
              className="btn-shelf btn-outline max-sm:w-full"
            >
              <Plus size={16} aria-hidden="true" />
              {slot !== undefined ? "Cadastrar um volume novo" : "Cadastrar volumes novos"}
            </Link>
          </div>
        )}
      </div>

      <div className="min-h-40 flex-1 overflow-y-auto px-3 py-2">
        {books === null ? (
          <p className="px-2 py-4 text-sm text-contrast/60">Carregando a estante…</p>
        ) : books.length === 0 ? (
          <p className="px-2 py-4 text-sm text-contrast/70">
            Nenhum livro fora de série na estante. Use “Cadastrar volumes novos” acima.
          </p>
        ) : visible.length === 0 ? (
          <p className="px-2 py-4 text-sm text-contrast/70">Nenhum livro encontrado.</p>
        ) : (
          <>
            {likely.length > 0 && (
              <section aria-label="Parecem ser desta série">
                <h3 className="px-2 pb-1 pt-2 text-[11px] uppercase tracking-widest text-contrast/55">
                  Parecem ser desta série
                </h3>
                <ul>{likely.map(renderBook)}</ul>
              </section>
            )}
            {others.length > 0 && (
              <section aria-label="Outros livros">
                <h3 className="px-2 pb-1 pt-3 text-[11px] uppercase tracking-widest text-contrast/55">
                  {likely.length > 0 ? "Outros livros" : "Sua estante"}
                </h3>
                <ul>{others.map(renderBook)}</ul>
              </section>
            )}
          </>
        )}
      </div>

      <ModalFooter>
        <FormError message={error} className="w-full" />
        <span className="mr-auto text-xs text-contrast/60">
          {count > 0 &&
            slot === undefined &&
            `${count} ${count === 1 ? "livro escolhido" : "livros escolhidos"} · o tipo passa a ser o da série`}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="btn-shelf btn-outline"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={save}
          disabled={isPending || count === 0 || hasProblem}
          className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending
            ? "Salvando..."
            : replace
              ? "Usar este livro"
              : slot !== undefined
                ? "Pôr neste espaço"
                : "Pôr na série"}
        </button>
      </ModalFooter>
    </Modal>
  );
}
