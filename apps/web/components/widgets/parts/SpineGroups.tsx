import Link from "next/link";
import type { ReactNode } from "react";

import BookSpine from "@/components/books/BookSpine";
import { getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";

import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./scrollClasses";

export type SpineGroup = {
  key: string;
  /* Nome do grupo (série, prateleira) embaixo das lombadas. */
  label: string;
  /* Linha embaixo do nome (ex.: "5 de 12 lidos"). */
  detail: ReactNode;
  /* Cor do nome (ex.: a da prateleira); sem ela, a do texto. */
  color?: string;
  href?: string | null;
  books: SpineBook[];
};

type SpineGroupsProps = {
  groups: SpineGroup[];
  isOwner: boolean;
  /* wide: grupos lado a lado, rolando para o lado; tall: um embaixo do outro, rolando para baixo. */
  layout: "row" | "stack";
};

/*
 * Grupos de lombadas com o nome embaixo (versão lombada de "Séries em
 * andamento" e "Prateleiras"): cada grupo é um pedaço de prateleira.
 */
export default function SpineGroups({ groups, isOwner, layout }: SpineGroupsProps) {
  return (
    <ul
      className={layout === "row" ? `${HORIZONTAL_SCROLL} items-end gap-6` : `${VERTICAL_SCROLL} flex flex-col gap-5`}
    >
      {groups.map((group) => (
        <li key={group.key} className={layout === "row" ? "shrink-0" : "min-w-0"}>
          {/*
            * Lombadas a 55%: cabem vários grupos na largura. O espaço em
            * cima deixa a lombada subir no hover sem ser cortada.
            */}
          <ul
            aria-label={group.label}
            className="scrollbar-none flex items-end gap-[3px] overflow-x-auto card-plank pt-5 [zoom:0.55]"
          >
            {group.books.map((book) => (
              <li key={book.id} className="shrink-0">
                <BookSpine
                  book={book}
                  look={getSpineLookForBook(book)}
                  quickView={{ bookId: book.id, isOwner }}
                />
              </li>
            ))}
          </ul>

          <div className="mt-2 min-w-0 max-w-64">
            {group.href ? (
              <Link
                href={group.href}
                className="block truncate text-sm font-medium hover:underline"
                style={group.color ? { color: group.color } : undefined}
              >
                {group.label}
              </Link>
            ) : (
              <span className="block truncate text-sm font-medium" style={group.color ? { color: group.color } : undefined}>
                {group.label}
              </span>
            )}
            <span className="block text-xs tabular-nums text-contrast/55">{group.detail}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
