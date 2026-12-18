import { redirect } from "next/navigation";

import LibraryBooks from "@/components/library/LibraryBooks";
import LibraryFrame from "@/components/library/LibraryFrame";
import PageStepper from "@/components/library/PageStepper";
import PagedBookcase from "@/components/library/PagedBookcase";
import ShelfActions from "@/components/library/ShelfActions";
import LibrarySelectionProvider from "@/components/library/selection/LibrarySelection";
import DeleteShelfForm from "@/components/shelves/DeleteShelfForm";
import { apiRequest } from "@/lib/api/server";
import { buildLibraryHref, LIBRARY_PAGE_SIZE } from "@rainbound/core/books/library";
import { toSpineBook } from "@rainbound/core/books/spine";
import { shelvesByBook } from "@rainbound/core/shelves/rules";

import {
  fetchLibraryBooks,
  fetchLibrarySpines,
  itemCount,
  shelfOptions,
  shelfSummaries,
  type LibraryViewProps,
} from "./shared";

/*
 * Os livros paginados: uma prateleira aberta, um tipo, a estante inteira
 * (?tipo=tudo) ou Todas sem agrupar. Lombadas: todos os livros, só com o
 * que a lombada mostra, paginados no navegador por fileiras cheias
 * (PagedBookcase, que mede quantos cabem).
 * Capas: LIBRARY_PAGE_SIZE por página, que já fecham as fileiras da grade.
 */
export default async function BooksView({ state, context, chrome }: LibraryViewProps) {
  const { shelf, page, linkParams } = state;
  const bySpineRows = state.view === "spines";

  /* Prateleira sua: os ids de todos os livros dela, para o formulário de editar. */
  const [spines, coverPage, shelfBookIds] = await Promise.all([
    bySpineRows ? fetchLibrarySpines(state) : null,
    bySpineRows ? null : fetchLibraryBooks(state, { page }),
    shelf ? apiRequest<number[]>(`/v1/shelves/${shelf.id}/book-ids`) : [],
  ]);
  const books = spines ?? coverPage?.books ?? [];
  const total = spines ? spines.length : (coverPage?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / LIBRARY_PAGE_SIZE));
  const pageHref = (target: number) => buildLibraryHref({ ...linkParams, page: target });

  /* Página além da última (ex.: depois de um filtro) leva à última (nas lombadas, quem ajusta é o navegador). */
  if (!bySpineRows && page > totalPages) {
    redirect(pageHref(totalPages));
  }

  return (
    <LibrarySelectionProvider
      pageBookIds={books.map((book) => book.id)}
      shelves={shelfOptions(context.shelves)}
      openShelfId={shelf?.id ?? null}
    >
      <LibraryFrame
        storage={chrome.storage}
        count={itemCount(total)}
        tabs={chrome.tabs}
        actions={
          shelf && (
            <ShelfActions
              shelf={{
                id: shelf.id,
                name: shelf.name,
                description: shelf.description,
                color: shelf.color,
                bookIds: shelfBookIds,
              }}
            />
          )
        }
        filterBar={chrome.filterBar(`Ver ${itemCount(total)}`)}
      >
        {books.length === 0 ? (
          chrome.emptyState
        ) : spines ? (
          <PagedBookcase
            books={spines}
            shelvesByBook={shelvesByBook(spines, shelfSummaries(context.shelves))}
            params={linkParams}
          />
        ) : (
          <>
            <LibraryBooks books={(coverPage?.books ?? []).map(toSpineBook)} />
            <PageStepper page={page} totalPages={totalPages} hrefFor={pageHref} />
          </>
        )}

        {shelf && <DeleteShelfForm shelf={shelf} />}
      </LibraryFrame>
    </LibrarySelectionProvider>
  );
}
