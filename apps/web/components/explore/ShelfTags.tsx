import Link from "next/link";

import { buildExploreHref } from "@rainbound/core/works/params";
import type { ShelfTag } from "@rainbound/core/works/server/shelves";

/*
 * Nomes de prateleira das pessoas (agrupados, sem dizer de quem), como
 * links para a grade das obras que mais aparecem neles. `counted` mostra
 * quantas pessoas usam cada nome.
 */
export default function ShelfTags({ tags, counted = true }: { tags: ShelfTag[]; counted?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag.key}>
          <Link
            href={buildExploreHref({ shelf: tag.key })}
            className="flex min-h-9 items-center gap-2 px-3 text-sm text-contrast ring-1 ring-inset ring-contrast/20 transition-colors hover:bg-primary hover:ring-primary"
          >
            {tag.label}
            {counted && (
              <span className="text-xs text-contrast/60">
                {tag.people}
                <span className="sr-only"> pessoas</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
