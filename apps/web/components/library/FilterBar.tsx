"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useTransition } from "react";
import { statusLabel, statusOptions } from "@rainbound/core/books/labels";
import { statusColor } from "@/components/books/statusColor";
import { saveLibraryPreferences } from "@/app/preferences/actions";
import { ALL_STATUS_PARAM, HIDE_SERIES_PARAM, SHOW_SERIES_PARAM, type SortOption } from "@rainbound/core/books/library";
import type { ReadingStatus } from "@rainbound/db/enums";
import CollapsibleFilters from "../common/CollapsibleFilters";
import SearchInput from "./SearchInput";
import SpineRibbon from "../books/SpineRibbon";
import { FilterButton } from "./FilterButton";

type FilterBarProps = {
  q?: string;
  status?: ReadingStatus;
  hideSeries?: boolean;
  sort: SortOption;
  marker?: "dot" | "ribbon";
  /* Controles extras à direita (ex.: alternar lombadas/capas). */
  children?: React.ReactNode;
};

export function FilterBar({
  q,
  status,
  hideSeries,
  sort,
  marker = "dot",
  children,
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [, startTransition] = useTransition();

  /*
   * Parte dos parâmetros atuais para não perder ordenação e
   * visualização ao buscar ou filtrar.
   */
  function navigate(changes: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString());

    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }

    /* Outro filtro, outra lista: volta para a primeira página. */
    params.delete("page");

    startTransition(() => {
      const queryString = params.toString();
      router.replace(queryString ? `/library?${queryString}` : "/library", {
        scroll: false,
      });
    });
  }

  function filterByStatus(next: ReadingStatus | null) {
    saveLibraryPreferences({ status: next }).catch(console.error);
    navigate({ status: next ?? ALL_STATUS_PARAM });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    navigate({ q: String(formData.get("q") ?? "").trim() });
  }

  const chipClass = (isActive: boolean) =>
    `flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-sm transition-colors ${
      isActive
        ? "bg-contrast/15 text-contrast"
        : "text-contrast/60 hover:bg-contrast/5 hover:text-contrast"
    }`;

  return (
    <div className="mb-10 flex flex-wrap items-center gap-2 bg-primary p-2">
      <form
        data-tour="library-search"
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-[1_1_16rem] gap-2"
      >
        <SearchInput q={q} />
      </form>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <FilterButton sort={sort} />
        {children}
      </div>

      {/*
        * Linha de baixo, inteira: busca e controles dividem a de cima. Os
        * filtros dá para esconder (mesmo botão do Catálogo do Explorar).
        */}
      <div data-tour="library-filters" className="basis-full">
        <CollapsibleFilters active={(status ? 1 : 0) + (hideSeries ? 1 : 0)}>
          <div role="group" aria-label="Filtrar por status" className="flex flex-wrap gap-0.5">
            <button
              type="button"
              aria-pressed={!status}
              onClick={() => filterByStatus(null)}
              className={chipClass(!status)}
            >
              Todos
            </button>

            {statusOptions.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={status === option}
                onClick={() => filterByStatus(option)}
                className={chipClass(status === option)}
              >
                {marker === "ribbon" ? (
                  <SpineRibbon status={option} className="spine-mark-chip" />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${statusColor[option]}`}
                  />
                )}
                {statusLabel[option]}
              </button>
            ))}

            {hideSeries !== undefined && (
              <>
                <span aria-hidden="true" className="mx-1 my-1.5 w-px bg-contrast/15" />
                <button
                  type="button"
                  aria-pressed={hideSeries}
                  title="Esconde os livros que são volume de uma série"
                  onClick={() => {
                    saveLibraryPreferences({ hideSeries: !hideSeries }).catch(console.error);
                    navigate({ series: hideSeries ? SHOW_SERIES_PARAM : HIDE_SERIES_PARAM });
                  }}
                  className={chipClass(hideSeries)}
                >
                  Sem séries
                </button>
              </>
            )}
          </div>
        </CollapsibleFilters>
      </div>
    </div>
  );
}
