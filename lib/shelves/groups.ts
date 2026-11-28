import { ContentType } from "@/generated/prisma/enums";
import type { Book, ReadingProgress } from "@/generated/prisma/client";
import { typeParam, typePluralLabel } from "@/lib/books/labels";
import {
  buildLibraryHref,
  SHELF_PREVIEW_SIZE,
  type LibraryParams,
} from "@/lib/books/library";

import {
  arrangeShelves,
  ownShelfKey,
  typeShelfKey,
  type ShelfSummary,
} from "./rules";

export type ShelfGroup = {
  key: string;
  name: string;
  color?: string;
  description?: string | null;
  /* Total na prateleira (com os filtros), não só os mostrados. */
  total: number;
  href: string;
  books: (Book & { progress: ReadingProgress | null })[];
  emptyShelf?: ShelfSummary;
  collapsed?: boolean;
};

/*
 * Prateleiras da visão geral da estante (as de tipo e as da pessoa), cada
 * uma com os primeiros livros e o link "Ver tudo", na ordem salva.
 */
export function buildShelfGroups<B extends ShelfGroup["books"][number]>({
  books,
  shelves,
  layout,
  linkParams,
  isFiltered,
}: {
  books: (B & { shelves: { shelfId: number }[] })[];
  shelves: ShelfSummary[];
  layout: { order: string[]; collapsed: string[] };
  linkParams: LibraryParams;
  isFiltered: boolean;
}) {
  const preview = (list: B[]) => list.slice(0, SHELF_PREVIEW_SIZE);

  return arrangeShelves<ShelfGroup>(
    [
      ...Object.values(ContentType).map((type) => {
        const list = books.filter((book) => book.type === type);

        return {
          key: typeShelfKey(type),
          name: typePluralLabel[type],
          total: list.length,
          href: buildLibraryHref({ ...linkParams, tipo: typeParam[type] }),
          books: preview(list),
        };
      }),
      ...shelves.map((shelf) => {
        const list = books.filter((book) =>
          book.shelves.some((link) => link.shelfId === shelf.id),
        );

        return {
          key: ownShelfKey(shelf.id),
          name: shelf.name,
          color: shelf.color,
          description: shelf.description,
          total: list.length,
          href: buildLibraryHref({ ...linkParams, prateleira: shelf.id }),
          books: preview(list),
          emptyShelf: list.length === 0 && !isFiltered ? shelf : undefined,
        };
      }),
    ],
    layout,
  );
}
