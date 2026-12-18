"use client";

import { Columns3, LayoutGrid } from "lucide-react";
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
  variant?: "bar" | "tiles";
};

/* Miniatura de cada visualização nos blocos: três lombadas na tábua ou quatro capas. */
function ViewPicture({ view }: { view: LibraryView }) {
  if (view === "spines") {
    return (
      <span aria-hidden="true" className="flex h-8 items-end gap-0.5 border-b-[3px] border-current">
        <span className="h-6 w-1.5 bg-spine-umber" />
        <span className="h-8 w-2 bg-spine-navy" />
        <span className="h-5 w-1.5 bg-spine-plum" />
      </span>
    );
  }

  return (
    <span aria-hidden="true" className="grid w-7 grid-cols-2 gap-0.5">
      <span className="h-4 bg-spine-umber" />
      <span className="h-4 bg-spine-navy" />
      <span className="h-4 bg-spine-sand" />
      <span className="h-4 bg-spine-plum" />
    </span>
  );
}

/*
 * Alterna a biblioteca entre lombadas e capas via `?view=`. A escolha fica
 * salva na conta para a próxima vez (saveLibraryPreferences).
 */
export default function ViewToggle({ view, params, variant = "bar" }: ViewToggleProps) {
  if (variant === "tiles") {
    return (
      <>
        {libraryViewOptions.map((option) => (
          <Link
            key={option.value}
            href={buildLibraryHref({ ...params, view: option.value })}
            scroll={false}
            onClick={() => {
              if (option.value !== view) saveLibraryPreferences({ view: option.value }).catch(console.error);
            }}
            aria-current={view === option.value ? "page" : undefined}
            className={`flex h-14 items-center gap-3 px-3 text-[15px] font-semibold transition-colors ${
              view === option.value ? "bg-contrast text-primary" : "bg-contrast/6 text-contrast hover:bg-contrast/10"
            }`}
          >
            <ViewPicture view={option.value} />
            {option.label}
          </Link>
        ))}
      </>
    );
  }

  return (
    <nav aria-label="Ver como" data-tour="library-view" className="grid h-10 grid-cols-2 border border-contrast/20 max-sm:h-11">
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
          className={`flex items-center justify-center gap-2 px-3.5 text-sm transition-colors ${
            view === option.value
              ? "bg-contrast text-primary"
              : "text-contrast/75 hover:text-contrast"
          }`}
        >
          {option.value === "spines" ? (
            <Columns3 size={16} aria-hidden="true" />
          ) : (
            <LayoutGrid size={16} aria-hidden="true" />
          )}
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
