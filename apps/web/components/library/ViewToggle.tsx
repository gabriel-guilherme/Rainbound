"use client";

import Link from "next/link";

import { saveLibraryPreferences } from "@/app/preferences/actions";
import {
  buildLibraryHref,
  libraryViewOptions,
  type LibraryParams,
  type LibraryView,
} from "@rainbound/core/books/library";

type ViewToggleProps = {
  view: LibraryView;
  /* Filtros e página atuais, mantidos ao trocar a visualização. */
  params: Omit<LibraryParams, "view">;
};

/*
 * Alterna a biblioteca entre lombadas e capas via `?view=`. A escolha fica
 * salva na conta para a próxima vez (saveLibraryPreferences).
 */
export default function ViewToggle({ view, params }: ViewToggleProps) {
  return (
    <nav aria-label="Visualização" data-tour="library-view" className="flex h-[38px] gap-0.5 border border-contrast/15 bg-darkest p-0.5">
      {libraryViewOptions.map((option) => (
        <Link
          key={option.value}
          href={buildLibraryHref({ ...params, view: option.value })}
          scroll={false}
          onClick={() => {
            if (option.value !== view) {
              saveLibraryPreferences({ view: option.value }).catch(console.error);
            }
          }}
          aria-current={view === option.value ? "page" : undefined}
          className={`flex items-center px-3 text-sm transition-colors ${
            view === option.value
              ? "bg-contrast text-primary"
              : "text-contrast/60 hover:text-contrast"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
