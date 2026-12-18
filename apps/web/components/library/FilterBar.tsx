"use client";

import { SlidersHorizontal } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState, useTransition, type ReactNode } from "react";

import { saveLibraryPreferences } from "@/app/preferences/actions";
import { ALL_STATUS_PARAM, HIDE_SERIES_PARAM, SHOW_SERIES_PARAM, type SortOption } from "@rainbound/core/books/library";
import type { ReadingStatus } from "@rainbound/db/enums";

import ActiveFilterChips from "./ActiveFilterChips";
import FilterSheet from "./FilterSheet";
import { FilterButton } from "./FilterButton";
import SearchInput from "./SearchInput";
import StatusChips from "./StatusChips";
import { useLibrarySelection } from "./selection/LibrarySelection";
import SelectionToggle from "./selection/SelectionToggle";
import SelectionToolbar from "./selection/SelectionToolbar";

type FilterBarProps = {
  q?: string;
  status?: ReadingStatus;
  hideSeries?: boolean;
  sort: SortOption;
  marker?: "dot" | "ribbon";
  showSort?: boolean;
  groupToggle?: { bar: ReactNode; sheet: ReactNode };
  viewToggle?: ReactNode;
  resultLabel: string;
};

/*
 * Barra de filtros da estante, presa logo abaixo da barra de navegação ao
 * rolar (no computador e no celular) e subindo junto quando ela some.
 *
 * Computador: uma linha só, com busca, status, "Sem séries", ordem,
 * "Agrupar por prateleira" e "Selecionar". Celular: busca, "Filtros" (a
 * gaveta, FilterSheet, com quantos estão ligados) e "Selecionar"; os
 * filtros ligados aparecem embaixo, cada um com o × que o tira. Com a
 * seleção em massa ligada, a barra vira a da seleção (SelectionToolbar).
 */
export function FilterBar({
  q,
  status,
  hideSeries,
  sort,
  marker = "dot",
  showSort = true,
  groupToggle,
  viewToggle,
  resultLabel,
}: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selection = useLibrarySelection();

  const [, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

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

  function setHideSeries(next: boolean) {
    saveLibraryPreferences({ hideSeries: next }).catch(console.error);
    navigate({ series: next ? HIDE_SERIES_PARAM : SHOW_SERIES_PARAM });
  }

  function setSort(next: SortOption) {
    saveLibraryPreferences({ sort: next }).catch(console.error);
    navigate({ sort: next });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    navigate({ q: String(formData.get("q") ?? "").trim() });
  }

  const wrapperClass =
    "sticky top-(--nav-offset) z-30 mb-6 shadow-[0_6px_0_rgb(0_0_0/0.25)] transition-[top] duration-300 ease-in-out";

  if (selection?.active) {
    return (
      <div className={wrapperClass}>
        <SelectionToolbar />
      </div>
    );
  }

  const activeCount = (status ? 1 : 0) + (hideSeries ? 1 : 0);


  return (
    <div className={`${wrapperClass} flex flex-wrap items-center gap-2 bg-primary p-2`}>
      <form
        data-tour="library-search"
        onSubmit={handleSubmit}
        className="flex min-w-0 flex-[1_1_0] gap-2 sm:flex-[0_1_15rem]"
      >
        <SearchInput q={q} openButton={false} />
      </form>

      {/* Celular: a gaveta de filtros. */}
      <button
        type="button"
        data-tour="library-filters"
        onClick={() => setSheetOpen(true)}
        aria-haspopup="dialog"
        className="flex h-11 shrink-0 cursor-pointer items-center gap-2 border border-contrast/30 px-3 text-sm text-contrast sm:hidden"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        Filtros
        {activeCount > 0 && (
          <span className="min-w-4.5 bg-danger px-1 text-[11px] font-semibold tabular-nums text-primary">
            {activeCount}
          </span>
        )}
      </button>

      {/* Computador: status e "Sem séries" na própria linha. */}
      <div
        role="group"
        aria-label="Filtrar por status"
        data-tour="library-filters"
        className="flex flex-wrap gap-0.5 max-sm:hidden"
      >
        <StatusChips status={status} onChange={filterByStatus} marker={marker} size="bar" />
      </div>

      {hideSeries !== undefined && (
        <>
          <span aria-hidden="true" className="h-6 w-px bg-contrast/15 max-sm:hidden" />
          <button
            type="button"
            aria-pressed={hideSeries}
            title="Esconde os livros que são volume de uma série"
            onClick={() => setHideSeries(!hideSeries)}
            className={`flex h-10 cursor-pointer items-center px-3 text-sm whitespace-nowrap transition-colors max-sm:hidden ${
              hideSeries ? "bg-contrast/15 text-contrast" : "text-contrast/65 hover:bg-contrast/5 hover:text-contrast"
            }`}
          >
            Sem séries
          </button>
        </>
      )}

      <span className="flex-1 max-sm:hidden" />

      <div className="flex items-center gap-2 max-sm:hidden">
        {showSort && <FilterButton sort={sort} />}
        {groupToggle?.bar}
      </div>

      <SelectionToggle />

      <ActiveFilterChips
        status={status}
        hideSeries={hideSeries}
        marker={marker}
        onClearStatus={() => filterByStatus(null)}
        onClearHideSeries={() => setHideSeries(false)}
      />

      <AnimatePresence>
        {sheetOpen && (
          <FilterSheet
            status={status}
            marker={marker}
            onStatus={filterByStatus}
            hideSeries={hideSeries}
            onHideSeries={setHideSeries}
            sort={showSort ? sort : null}
            onSort={setSort}
            viewToggle={viewToggle}
            groupToggle={groupToggle?.sheet}
            resultLabel={resultLabel}
            onClear={() => {
              saveLibraryPreferences({ status: null, ...(hideSeries !== undefined ? { hideSeries: false } : {}) }).catch(
                console.error,
              );
              navigate({
                status: ALL_STATUS_PARAM,
                q: "",
                ...(hideSeries !== undefined ? { series: SHOW_SERIES_PARAM } : {}),
              });
            }}
            onClose={() => setSheetOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
