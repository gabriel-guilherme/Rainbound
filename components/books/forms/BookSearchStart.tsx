"use client";

import Image from "next/image";
import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";

import { DEFAULT_COVER } from "@/lib/books/labels";

import {
  openLibraryCoverUrl,
  useOpenLibrarySearch,
  type OpenLibraryBook,
} from "./useOpenLibrarySearch";

type BookSearchStartProps = {
  onSelect: (book: OpenLibraryBook) => void;
  onManual: (query: string) => void;
};

/*
 * Entrada do cadastro: "Que livro chegou?" com a busca no Open Library em
 * destaque. Escolher um resultado (ou "preencher à mão") abre a ficha.
 */
export default function BookSearchStart({ onSelect, onManual }: BookSearchStartProps) {
  const [query, setQuery] = useState("");
  const { books, isLoading, searched } = useOpenLibrarySearch(query, 8);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div>
        <p className="mb-3 text-xs uppercase tracking-[0.3em] text-danger sm:text-sm">
          Colocar na estante
        </p>

        <h1 className="title-shelf text-[clamp(3.5rem,11vw,6rem)] text-contrast">
          Que livro chegou?
        </h1>
      </div>

      <label className="flex h-16 items-center gap-3 border-2 border-interaction bg-darkest px-4 sm:px-5">
        <Search size={22} aria-hidden="true" className="shrink-0 text-interaction" />

        <input
          type="search"
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Título, autor ou ISBN"
          aria-label="Buscar o livro na Open Library"
          className="min-w-0 flex-1 bg-transparent text-lg text-contrast outline-none placeholder:text-contrast/40 sm:text-xl"
        />

        <span className="hidden shrink-0 text-xs text-contrast/50 sm:inline">Open Library</span>
      </label>

      <div aria-live="polite" className="-mt-4 flex flex-col">
        {isLoading && books.length === 0 && (
          <p className="px-4 py-3 text-sm text-contrast/60">Buscando livros…</p>
        )}

        {searched && books.length === 0 && (
          <p className="px-4 py-3 text-sm text-contrast/60">
            Nada encontrado para &quot;{query.trim()}&quot;.
          </p>
        )}

        {books.length > 0 && (
          <ul aria-label="Resultados da Open Library" className="flex flex-col">
            {books.map((book) => (
              <li key={book.key}>
                <button
                  type="button"
                  onClick={() => onSelect(book)}
                  className="grid w-full cursor-pointer grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-contrast/5 focus-visible:bg-contrast/5"
                >
                  <span className="relative aspect-[7/10] w-full bg-primary">
                    <Image
                      src={book.cover_i ? openLibraryCoverUrl(book.cover_i, "M") : DEFAULT_COVER}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </span>

                  <span className="min-w-0">
                    <span className="block truncate font-medium text-contrast">{book.title}</span>
                    <span className="block truncate text-sm text-contrast/60">
                      {[
                        book.author_name?.slice(0, 2).join(", ") || "Autor desconhecido",
                        book.first_publish_year,
                        book.number_of_pages_median && `${book.number_of_pages_median} páginas`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>

                  <ArrowRight size={18} aria-hidden="true" className="text-contrast/40" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={() => onManual(query.trim())}
        className="w-fit cursor-pointer text-sm text-contrast underline decoration-contrast/30 underline-offset-4 transition-colors hover:text-danger hover:decoration-danger"
      >
        {searched || query.trim() ? "Não achou? Preencher à mão" : "Preencher à mão"}
      </button>
    </div>
  );
}
