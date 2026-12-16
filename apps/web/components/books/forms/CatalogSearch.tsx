"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toolbarFieldClass as stylePattern } from "@/components/common/fieldStyles";

import type { ContentType } from "@rainbound/db/enums";
import { SOURCE_LABEL, type CatalogMode, type CatalogResult } from "@rainbound/core/search/rules";

import { useCatalogSearch } from "./useCatalogSearch";
import { formatCreators } from "@rainbound/core/books/creators";

type CatalogSearchProps = {
  onSelect: (result: CatalogResult) => void;
  /* Escolhe a fonte: mangá na AniList, quadrinho no Metron, o resto no Open Library. */
  type: ContentType;
  mode?: CatalogMode;
};

/*
 * Busca compacta (botão que abre um campo com lista), usada na ficha do
 * livro para trocar os dados já preenchidos e no cadastro de série. A
 * busca grande, da entrada do cadastro, é a BookSearchStart.
 */
export default function CatalogSearch({ onSelect, type, mode = "work" }: CatalogSearchProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { results, isLoading, searched, error } = useCatalogSearch(query, type, mode);
  const noun = mode === "series" ? "série" : "obra";

  const searchInputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!searchOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  function openSearch() {
    setSearchOpen(true);

    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
  }

  function selectResult(result: CatalogResult) {
    onSelect(result);

    setQuery("");
    setSearchOpen(false);
  }

  return (
    <div
      ref={rootRef}
      data-tour="add-catalog"
      className={[
        "relative flex min-w-0 justify-end",
        searchOpen ? "flex-1 max-sm:basis-full" : "shrink-0",
      ].join(" ")}
    >
      {searchOpen ? (
        <div className="relative w-full sm:max-w-sm">
          <input
            ref={searchInputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={mode === "series" ? "Nome da série..." : "Título, autor ou ISBN..."}
            aria-label={`Buscar ${noun}`}
            /* 16px no celular: abaixo disso o iPhone dá zoom ao focar. */
            className={`${stylePattern} w-full max-sm:text-base`}
          />

          {(isLoading || searched) && (
            <div
              role="listbox"
              aria-label="Resultados da busca"
              className="absolute left-0 top-full z-20 mt-2 max-h-[60vh] w-full overflow-y-auto scrollbar-thin-inverse bg-contrast shadow-hard"
            >
              {error ? (
                <p className="px-3 py-2 text-sm text-primary/80">{error}</p>
              ) : isLoading && results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-primary/70">Buscando…</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-primary/70">Nada encontrado. Dá para preencher à mão.</p>
              ) : (
                results.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectResult(result)}
                    className="block w-full cursor-pointer border-b border-primary/10 px-3 py-2 text-left text-sm text-primary transition last:border-b-0 hover:bg-interaction/40"
                  >
                    <span className="block font-semibold">{result.title}</span>

                    <span className="block text-xs text-primary/70">
                      {[
                        formatCreators(result.creator) || "Autor desconhecido",
                        result.year,
                        result.totalVolumes && `${result.totalVolumes} volumes`,
                        SOURCE_LABEL[result.source],
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={openSearch}
          className={`${stylePattern} flex h-10 cursor-pointer items-center justify-center gap-2 px-3`}
        >
          <Search size={18} aria-hidden="true" />
          <span>Buscar {noun}</span>
        </button>
      )}
    </div>
  );
}
