"use client";

import Image from "next/image";
import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";

import SegmentedControl from "@/components/settings/SegmentedControl";
import { ContentType } from "@rainbound/db/enums";
import { DEFAULT_COVER, typeOptions } from "@rainbound/core/books/labels";
import { SOURCE_LABEL, type CatalogResult } from "@rainbound/core/search/rules";

import { useCatalogSearch } from "./useCatalogSearch";
import { formatCreators } from "@rainbound/core/books/creators";

type BookSearchStartProps = {
  onSelect: (result: CatalogResult, type: ContentType) => void;
  onManual: (query: string, type: ContentType) => void;
};

/* Onde cada tipo é procurado, para a pessoa saber de onde vêm os dados. */
const SOURCE_HINT: Record<ContentType, string> = {
  BOOK: "Open Library",
  COMIC: "Metron e Open Library",
  MANGA: "AniList e Open Library",
  WEBTOON: "AniList e Open Library",
};

/*
 * Entrada do cadastro: "Buscar" com a busca nos catálogos em destaque.
 * O tipo escolhido decide a fonte e já vai para a ficha. Escolher um
 * resultado (ou "preencher à mão") abre a ficha.
 */
export default function BookSearchStart({ onSelect, onManual }: BookSearchStartProps) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ContentType>(ContentType.BOOK);
  const { results, isLoading, searched, error } = useCatalogSearch(query, type);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div>
        <p className="mb-3 text-xs eyebrow text-danger sm:text-sm">Nova obra</p>

        <h1 className="title-shelf text-[clamp(3.5rem,11vw,6rem)] text-contrast">Buscar</h1>
      </div>

      <div className="flex flex-col gap-3">
        <SegmentedControl label="Tipo" options={typeOptions} value={type} onChange={setType} />

        <label className="flex h-16 items-center gap-3 border-2 border-interaction bg-darkest px-4 sm:px-5">
          <Search size={22} aria-hidden="true" className="shrink-0 text-interaction" />

          <input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={type === ContentType.BOOK ? "Título, autor ou ISBN" : "Título da obra ou da série"}
            aria-label="Buscar a obra"
            className="min-w-0 flex-1 bg-transparent text-lg text-contrast outline-none placeholder:text-contrast/40 sm:text-xl"
          />

          <span className="hidden shrink-0 text-xs text-contrast/50 sm:inline">{SOURCE_HINT[type]}</span>
        </label>
      </div>

      <div aria-live="polite" className="-mt-4 flex flex-col">
        {error && <p className="px-4 py-3 text-sm text-danger">{error}</p>}

        {!error && isLoading && results.length === 0 && (
          <p className="px-4 py-3 text-sm text-contrast/60">Buscando…</p>
        )}

        {!error && searched && results.length === 0 && (
          <p className="px-4 py-3 text-sm text-contrast/60">Nada encontrado para &quot;{query.trim()}&quot;.</p>
        )}

        {results.length > 0 && (
          <ul aria-label="Resultados da busca" className="flex flex-col">
            {results.map((result) => (
              <li key={result.id}>
                <button
                  type="button"
                  onClick={() => onSelect(result, type)}
                  className="grid w-full cursor-pointer grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-contrast/5 focus-visible:bg-contrast/5"
                >
                  <span className="relative aspect-[7/10] w-full bg-primary">
                    <Image src={result.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="44px" className="object-cover" />
                  </span>

                  <span className="min-w-0">
                    <span className="block truncate font-medium text-contrast">{result.title}</span>
                    <span className="block truncate text-sm text-contrast/60">
                      {[
                        formatCreators(result.creator) || "Autor desconhecido",
                        result.year,
                        result.pageCount && `${result.pageCount} páginas`,
                        result.totalVolumes && `${result.totalVolumes} volumes`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <span className="block text-[11px] uppercase tracking-widest text-contrast/40">
                      {SOURCE_LABEL[result.source]}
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
        onClick={() => onManual(query.trim(), type)}
        className="w-fit cursor-pointer text-sm text-contrast underline decoration-contrast/30 underline-offset-4 transition-colors hover:text-danger hover:decoration-danger"
      >
        {searched || query.trim() ? "Não achou? Preencher à mão" : "Preencher à mão"}
      </button>
    </div>
  );
}
