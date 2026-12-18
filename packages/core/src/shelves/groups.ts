import { ContentType } from "@rainbound/db/enums";
import type { Book, ReadingProgress } from "@rainbound/db/client";
import { typeParam, typePluralLabel } from "../books/labels";
import {
  buildLibraryHref,
  SERIES_SHELF_PARAM,
  SHELF_PREVIEW_SIZE,
  type LibraryParams,
} from "../books/library";
import type { listUserSeries } from "../series/server";

import {
  arrangeShelves,
  ownShelfKey,
  SERIES_SHELF_KEY,
  typeShelfKey,
  type ShelfSummary,
} from "./rules";

export type SeriesShelfItem = Awaited<ReturnType<typeof listUserSeries>>[number];

export type ShelfGroup = {
  key: string;
  shelfId: number;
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
 * Prateleiras da visão geral da estante: só as que a pessoa criou, cada uma
 * com os primeiros livros (o nome abre a prateleira), na ordem salva. As de tipo e
 * a de séries ficam só nas abas (buildShelfTabs).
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
      ...shelves.map((shelf) => {
        const list = books.filter((book) =>
          book.shelves.some((link) => link.shelfId === shelf.id),
        );

        return {
          key: ownShelfKey(shelf.id),
          shelfId: shelf.id,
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

export type ShelfTab = {
  key: string;
  label: string;
  href: string;
  count: number | null;
  active: boolean;
};

/* Chave da aba "Todas" (a estante inteira, sem prateleira aberta). */
export const ALL_SHELVES_TAB = "all";

/*
 * Abas da estante, para trocar sem sair dela: "Todas" (a visão por
 * prateleiras da pessoa) e depois as de tipo (só as que a pessoa tem; sem a
 * contagem, todas) e a de séries, na ordem salva. As prateleiras da pessoa
 * não têm aba fixa (ficam na visão por prateleiras): a aberta (`openShelf`)
 * entra no fim, marcada, enquanto estiver aberta.
 * `linkParams`: os filtros mantidos (sem prateleira, tipo nem página).
 */
export function buildShelfTabs({
  typeCounts,
  seriesCount,
  layout,
  linkParams,
  current,
  openShelf,
}: {
  typeCounts: Partial<Record<ContentType, number>> | undefined;
  seriesCount: number;
  layout: { order: string[]; collapsed: string[] };
  linkParams: LibraryParams;
  current: string;
  openShelf?: { id: number; name: string; count: number };
}): ShelfTab[] {
  const base = { ...linkParams, tipo: undefined, prateleira: undefined, page: undefined };

  const shelfTabs = arrangeShelves<Omit<ShelfTab, "active">>(
    [
      ...Object.values(ContentType)
        .filter((type) => !typeCounts || (typeCounts[type] ?? 0) > 0)
        .map((type) => ({
          key: typeShelfKey(type),
          label: typePluralLabel[type],
          href: buildLibraryHref({ ...base, tipo: typeParam[type] }),
          count: typeCounts ? (typeCounts[type] ?? 0) : null,
        })),
      ...(seriesCount > 0
        ? [
            {
              key: SERIES_SHELF_KEY,
              label: "Séries",
              href: buildLibraryHref({ ...base, tipo: SERIES_SHELF_PARAM }),
              count: seriesCount,
            },
          ]
        : []),
    ],
    layout,
  );

  const allTab = { key: ALL_SHELVES_TAB, label: "Todas", href: buildLibraryHref(base), count: null };
  const openTab = openShelf
    ? [
        {
          key: ownShelfKey(openShelf.id),
          label: openShelf.name,
          href: buildLibraryHref({ ...base, prateleira: openShelf.id }),
          count: openShelf.count,
        },
      ]
    : [];

  /* Sem o `collapsed` da arrumação: minimizar vale só para a visão geral. */
  return [allTab, ...shelfTabs, ...openTab].map(({ key, label, href, count }) => ({
    key,
    label,
    href,
    count,
    active: key === current,
  }));
}
