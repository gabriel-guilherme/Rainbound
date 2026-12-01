"use client";

import { useState } from "react";

import { saveLibraryPreferences } from "@/app/preferences/actions";
import SettingSwitch from "@/components/common/SettingSwitch";
import { toolbarFieldClass } from "@/components/common/fieldStyles";
import { libraryViewOptions, sortOptions, type LibraryView, type SortOption } from "@/lib/books/library";
import { isSortOption, type LibraryPreferences } from "@/lib/preferences/rules";

import SegmentedControl from "./SegmentedControl";
import SettingsRow from "./SettingsRow";

/*
 * Como a estante abre sem filtros na URL: visualização, ordem e separar
 * por prateleiras. As mesmas escolhas da barra de filtros, que também as
 * grava (saveLibraryPreferences).
 */
export default function LibrarySettings({ initial }: { initial: LibraryPreferences }) {
  const [view, setView] = useState<LibraryView>(initial.view);
  const [sort, setSort] = useState<SortOption>(initial.sort);
  const [shelves, setShelves] = useState(initial.shelves);

  function save(patch: Partial<Pick<LibraryPreferences, "view" | "sort" | "shelves">>) {
    saveLibraryPreferences(patch).catch(console.error);
  }

  return (
    <>
      <SettingsRow label="Visualização" hint="Lombadas na estante ou capas em grade.">
        <SegmentedControl
          label="Visualização da estante"
          options={libraryViewOptions}
          value={view}
          onChange={(next) => {
            setView(next);
            save({ view: next });
          }}
        />
      </SettingsRow>

      <SettingsRow label="Ordem" hint="Como os livros aparecem ao abrir a estante.">
        <label htmlFor="settings-sort" className="sr-only">
          Ordem da estante
        </label>
        <select
          id="settings-sort"
          value={sort}
          onChange={(event) => {
            const next = event.target.value;

            if (!isSortOption(next)) return;

            setSort(next);
            save({ sort: next });
          }}
          className={`${toolbarFieldClass} min-w-48 cursor-pointer`}
        >
          {sortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </SettingsRow>

      <div className="flex flex-col gap-1 px-5 py-4 sm:px-6">
        <SettingSwitch
          label="Separar por prateleiras"
          checked={shelves}
          onChange={(next) => {
            setShelves(next);
            save({ shelves: next });
          }}
        />
        <p className="text-xs text-contrast/70">
          {shelves
            ? "A estante mostra cada prateleira separada (tipos e as suas)."
            : "A estante mostra todos os livros juntos."}
        </p>
      </div>
    </>
  );
}
