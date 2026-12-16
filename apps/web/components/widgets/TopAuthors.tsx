import Link from "next/link";

import { buildLibraryHref } from "@rainbound/core/books/library";

import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadTopAuthorsData } from "@rainbound/core/widgets/authors";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Autores mais lidos": quantos livros lidos de cada autor (um livro com
 * dois autores conta para os dois), com uma barra proporcional ao
 * primeiro. Grafias com e sem acento contam juntas; mostra a mais usada.
 * Para o dono, cada autor abre a estante buscando por ele.
 */
export default async function TopAuthors({ variant, look, owner, isOwner }: WidgetProps) {
  const { top } = await loadWidgetData<typeof loadTopAuthorsData>("authors", { variant, look, owner, isOwner });

  const max = top[0]?.count ?? 1;

  return (
    <WidgetCard title="Autores mais lidos">
      {top.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhum livro lido ainda.</p>
      ) : (
        <ol className={`${VERTICAL_SCROLL} ${variant === "wide" ? "grid gap-x-8 gap-y-3 sm:grid-cols-2" : "flex flex-col gap-3"}`}>
          {top.map((author, index) => (
            <li key={author.name} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span aria-hidden="true" className="title-shelf w-5 shrink-0 text-xl text-contrast/40">
                    {index + 1}
                  </span>
                  {isOwner ? (
                    <Link href={buildLibraryHref({ q: author.name })} className="truncate text-sm hover:text-danger">
                      {author.name}
                    </Link>
                  ) : (
                    <span className="truncate text-sm">{author.name}</span>
                  )}
                </span>
                <span className="shrink-0 text-xs tabular-nums text-contrast/55">
                  {author.count} {author.count === 1 ? "lido" : "lidos"}
                </span>
              </div>

              <div aria-hidden="true" className="ml-7 h-1.5 bg-darkest/50">
                <div className="h-full bg-interaction bar-grow" style={{ width: `${(author.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  );
}
