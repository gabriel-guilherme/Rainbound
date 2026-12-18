import Link from "next/link";

import LibraryFrame from "@/components/library/LibraryFrame";
import ShelfSections from "@/components/library/ShelfSections";
import ShelvesInvite from "@/components/library/ShelvesInvite";
import LibrarySelectionProvider from "@/components/library/selection/LibrarySelection";
import { ALL_BOOKS_PARAM, buildLibraryHref } from "@rainbound/core/books/library";
import { buildShelfGroups } from "@rainbound/core/shelves/groups";
import { shelvesByBook } from "@rainbound/core/shelves/rules";

import {
  fetchLibraryBooks,
  itemCount,
  shelfOptions,
  shelfSummaries,
  type LibraryState,
  type LibraryViewProps,
} from "./shared";

/* "50 itens" no cabeçalho de Todas: leva à estante inteira, sem prateleiras. */
function AllItemsLink({ state, total }: { state: LibraryState; total: number }) {
  if (total === 0) return null;

  return (
    <Link
      href={buildLibraryHref({ ...state.linkParams, tipo: ALL_BOOKS_PARAM })}
      className="underline-offset-4 transition-colors hover:text-contrast hover:underline"
    >
      {itemCount(total)}
    </Link>
  );
}

/*
 * Todas, com "Agrupar por prateleira" ligado: as prateleiras que a pessoa
 * criou, na ordem salva pelas setas (os tipos e as séries ficam nas abas).
 * Sem nenhuma, o convite para criar a primeira, no lugar das obras.
 */
export default async function ShelvesOverview({ state, context, chrome }: LibraryViewProps) {
  const { shelves, library } = context;

  if (shelves.length === 0) {
    const total = Object.values(context.typeCounts).reduce((sum, count) => sum + count, 0);

    return (
      <LibraryFrame
        storage={chrome.storage}
        count={<AllItemsLink state={state} total={total} />}
        tabs={chrome.tabs}
        filterBar={chrome.filterBar("Pronto")}
      >
        <ShelvesInvite />
      </LibraryFrame>
    );
  }

  const { books } = await fetchLibraryBooks(state, { all: true });
  const summaries = shelfSummaries(shelves);

  const allGroups = buildShelfGroups({
    books,
    shelves: summaries,
    layout: library.shelfLayout,
    linkParams: state.linkParams,
    isFiltered: state.isFiltered,
  });

  /*
   * Aparecem as que têm livros e as vazias (com o convite para colocar
   * livros, menos com filtro). Minimizadas mostram só o cabeçalho.
   */
  const visibleGroups = allGroups.filter((group) => group.total > 0 || group.emptyShelf);

  /* Livros na tela (o mesmo pode estar em várias prateleiras), para "Marcar todos". */
  const shownBookIds = [...new Set(visibleGroups.flatMap((group) => group.books.map((book) => book.id)))];

  return (
    <LibrarySelectionProvider pageBookIds={shownBookIds} shelves={shelfOptions(shelves)} openShelfId={null}>
      <LibraryFrame
        storage={chrome.storage}
        count={<AllItemsLink state={state} total={books.length} />}
        tabs={chrome.tabs}
        filterBar={chrome.filterBar(`Ver ${itemCount(books.length)}`)}
      >
        {books.length === 0 && state.isFiltered ? (
          chrome.emptyState
        ) : (
          <>
            {books.length === 0 && chrome.emptyState}
            <ShelfSections
              groups={visibleGroups}
              order={allGroups.map((group) => group.key)}
              collapsed={library.shelfLayout.collapsed}
              view={state.view}
              shelvesByBook={shelvesByBook(books, summaries)}
            />
          </>
        )}
      </LibraryFrame>
    </LibrarySelectionProvider>
  );
}
