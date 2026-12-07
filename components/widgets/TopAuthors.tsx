import Link from "next/link";

import { ReadingStatus } from "@/generated/prisma/enums";
import { normalizeCreatorName, parseCreators } from "@/lib/books/creators";
import { buildLibraryHref } from "@/lib/books/library";
import { visibleBooks } from "@/lib/books/privacy";
import { prisma } from "@/lib/services/prisma";

import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/*
 * "Autores mais lidos": quantos livros lidos de cada autor (um livro com
 * dois autores conta para os dois), com uma barra proporcional ao
 * primeiro. Grafias com e sem acento contam juntas; mostra a mais usada.
 * Para o dono, cada autor abre a estante buscando por ele.
 */
export default async function TopAuthors({ variant, owner, isOwner }: WidgetProps) {
  const books = await prisma.book.findMany({
    where: { userId: owner.id, status: ReadingStatus.READ, creator: { not: null }, ...visibleBooks(isOwner) },
    select: { creator: true },
  });

  const authors = new Map<string, { count: number; names: Map<string, number> }>();

  for (const book of books) {
    for (const name of new Set(parseCreators(book.creator))) {
      const key = normalizeCreatorName(name);
      const entry = authors.get(key) ?? { count: 0, names: new Map() };

      entry.count += 1;
      entry.names.set(name, (entry.names.get(name) ?? 0) + 1);
      authors.set(key, entry);
    }
  }

  const top = [...authors.values()]
    .map((entry) => ({
      name: [...entry.names].sort((a, b) => b[1] - a[1])[0][0],
      count: entry.count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "pt-BR"))
    .slice(0, 20);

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
