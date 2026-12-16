import Link from "next/link";
import { Layers } from "lucide-react";
import { redirect } from "next/navigation";
import { requireApprovedUser } from "@/lib/auth/session";

import { FilterBar } from "@/components/library/FilterBar";
import LibraryBooks from "@/components/library/LibraryBooks";
import LibraryEmptyState from "@/components/library/LibraryEmptyState";
import LibraryHeader from "@/components/library/LibraryHeader";
import Pagination from "@/components/library/Pagination";
import ShelfPageHeader from "@/components/library/ShelfPageHeader";
import ShelfSections from "@/components/library/ShelfSections";
import ShelvesToggle from "@/components/library/ShelvesToggle";
import ViewToggle from "@/components/library/ViewToggle";
import DeleteShelfForm from "@/components/shelves/DeleteShelfForm";
import { contentTypeFromParam, isReadingStatus, typeParam, typePluralLabel } from "@rainbound/core/books/labels";
import { isSortOption } from "@rainbound/core/preferences/rules";
import {
  ALL_BOOKS_PARAM,
  ALL_STATUS_PARAM,
  buildLibraryHref,
  HIDE_SERIES_PARAM,
  isLibraryView,
  SHOW_SERIES_PARAM,
  LIBRARY_PAGE_SIZE,
  parsePageParam,
} from "@rainbound/core/books/library";
import { buildShelfGroups } from "@rainbound/core/shelves/groups";
import { shelvesByBook } from "@rainbound/core/shelves/rules";
import type { getLibraryContext } from "@rainbound/core/views/library";
import { ListBooksResponseSchema, StorageUsageSchema, type ListBooksQuery } from "@rainbound/contracts/books";

import { apiRequest } from "@/lib/api/server";

function itemCount(total: number) {
  return `${total} ${total === 1 ? "item" : "itens"}`;
}

export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    series?: string;
    q?: string;
    sort?: string;
    view?: string;
    page?: string;
    tipo?: string;
    prateleira?: string;
  }>;
}) {
  await requireApprovedUser();

  const {
    status,
    series,
    q,
    sort: sortParam,
    view: viewParam,
    page: pageParam,
    tipo,
    prateleira,
  } = await searchParams;

  /*
   * Sem ?view= ou ?sort= na URL, vale o que a pessoa escolheu da última
   * vez (salvo na conta por ViewToggle e FilterButton). Os links da página
   * levam os dois explícitos.
   */
  const { library: saved, shelves, seriesCount } = await apiRequest<Awaited<ReturnType<typeof getLibraryContext>>>(
    "/v1/library/context",
  );
  const view = isLibraryView(viewParam) ? viewParam : saved.view;
  const sort = isSortOption(sortParam) ? sortParam : saved.sort;
  const page = parsePageParam(pageParam);

  /*
   * Status da URL (?status=todos: nenhum); sem o parâmetro, o último
   * escolhido, salvo na conta. Inválido é ignorado.
   */
  const statusFilter =
    status === undefined ? (saved.status ?? undefined) : isReadingStatus(status) ? status : undefined;
  /*
   * Sem volumes de série (?series=ocultar|mostrar; sem o parâmetro, a última
   * escolha salva na conta). Só faz sentido para quem tem série.
   */
  const hasSeries = seriesCount > 0;
  const hideSeries =
    hasSeries &&
    (series === HIDE_SERIES_PARAM ? true : series === SHOW_SERIES_PARAM ? false : saved.hideSeries);

  /*
   * Qual prateleira está aberta: uma sua (?prateleira=), uma de tipo
   * (?tipo=mangas) ou a estante inteira (?tipo=tudo). Sem nenhuma, a
   * estante mostra todas as prateleiras, uma embaixo da outra.
   */
  const shelfId = prateleira ? Number(prateleira) : null;
  const shelf = shelfId ? (shelves.find((item) => item.id === shelfId) ?? null) : null;

  if (prateleira && !shelf) {
    redirect("/library");
  }

  const typeFilter = shelf ? null : contentTypeFromParam(tipo);
  const showAll = !shelf && !typeFilter && tipo === ALL_BOOKS_PARAM;
  /* A estante em si (sem prateleira aberta): separada por prateleiras ou tudo junto. */
  const isMain = !shelf && !typeFilter && !showAll;
  const isOverview = isMain && saved.shelves;
  const isFiltered = Boolean(q || statusFilter || hideSeries);

  /* Os livros vêm da API (/v1/books), com os mesmos filtros da página. */
  const bookQuery: ListBooksQuery = {
    q,
    status: statusFilter,
    hideSeries: hideSeries || undefined,
    type: typeFilter ?? undefined,
    shelfId: shelf?.id,
    sort,
  };
  const listBooks = (extra: ListBooksQuery) =>
    apiRequest("/v1/books", { query: { ...bookQuery, ...extra }, schema: ListBooksResponseSchema });
  const getStorage = () => apiRequest("/v1/storage", { schema: StorageUsageSchema });

  const shelfSummaries = shelves.map(({ id, name, description, color }) => ({
    id,
    name,
    description,
    color,
  }));

  /* Filtros mantidos nos links (paginação, visualização). */
  const linkParams = {
    q,
    status: statusFilter ?? ALL_STATUS_PARAM,
    hideSeries: hasSeries ? hideSeries : undefined,
    sort,
    view,
    tipo: shelf ? undefined : typeFilter ? typeParam[typeFilter] : showAll ? ALL_BOOKS_PARAM : undefined,
    prateleira: shelf?.id,
  };

  const filterBar = (
    <FilterBar
      q={q}
      status={statusFilter}
      hideSeries={hasSeries ? hideSeries : undefined}
      sort={sort}
      marker={view === "spines" ? "ribbon" : "dot"}
    >
      {isMain && <ShelvesToggle enabled={saved.shelves} />}
      {seriesCount > 0 && (
        <Link
          href="/library/series"
          data-tour="library-series"
          aria-label={`Séries (${seriesCount})`}
          className="flex h-[38px] items-center gap-2 border border-contrast/15 bg-darkest px-3 text-sm text-contrast/80 transition-colors hover:border-contrast/30 hover:text-contrast"
        >
          <Layers size={16} aria-hidden="true" />
          <span className="max-sm:sr-only">Séries</span>
          <span className="tabular-nums text-contrast/50">{seriesCount}</span>
        </Link>
      )}
      <ViewToggle view={view} params={{ ...linkParams, page: isOverview ? undefined : page }} />
    </FilterBar>
  );

  const emptyState = (
    <LibraryEmptyState
      isMain={isMain}
      clearFiltersHref={
        isFiltered
          ? buildLibraryHref({
              ...linkParams,
              q: undefined,
              status: ALL_STATUS_PARAM,
              hideSeries: hasSeries ? false : undefined,
            })
          : undefined
      }
    />
  );

  /* ---- Visão por prateleiras ---- */

  if (isOverview) {
    const [{ books }, storage] = await Promise.all([listBooks({ all: true }), getStorage()]);

    /* Todas as prateleiras (de tipo e da pessoa), na ordem salva pelas setas. */
    const allGroups = buildShelfGroups({
      books,
      shelves: shelfSummaries,
      layout: saved.shelfLayout,
      linkParams,
      isFiltered,
    });

    /*
     * Aparecem: tipo com livros e prateleira sua (vazia, com o convite para
     * colocar livros, menos com filtro). Minimizadas mostram só o cabeçalho.
     */
    const visibleGroups = allGroups.filter((group) => group.total > 0 || group.emptyShelf);

    return (
      <div className="mx-auto max-w-7xl px-4 py-10 pt-32">
        <LibraryHeader
          storage={storage}
          count={
            books.length > 0 && (
              <Link
                href={buildLibraryHref({ ...linkParams, tipo: ALL_BOOKS_PARAM })}
                className="underline-offset-4 transition-colors hover:text-contrast hover:underline"
              >
                {itemCount(books.length)}
              </Link>
            )
          }
        />

        {filterBar}

        {books.length === 0 && (isFiltered || shelves.length === 0) ? (
          emptyState
        ) : (
          <>
            {books.length === 0 && emptyState}
            <ShelfSections
              groups={visibleGroups}
              order={allGroups.map((group) => group.key)}
              collapsed={saved.shelfLayout.collapsed}
              hasOwnShelves={shelves.length > 0}
              view={view}
              shelvesByBook={shelvesByBook(books, shelfSummaries)}
            />
          </>
        )}
      </div>
    );
  }

  /* ---- Uma prateleira aberta (ou a estante inteira), com paginação ---- */

  /* Prateleira sua: os ids de todos os livros dela, para o formulário de editar. */
  const [{ books, total: totalItems }, storage, shelfBookIds] = await Promise.all([
    listBooks({ page }),
    isMain ? getStorage() : null,
    shelf ? apiRequest<number[]>(`/v1/shelves/${shelf.id}/book-ids`) : [],
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / LIBRARY_PAGE_SIZE));

  /* Página além da última (ex.: depois de um filtro) leva à última. */
  if (page > totalPages) {
    redirect(buildLibraryHref({ ...linkParams, page: totalPages }));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pt-32">
      {isMain && storage ? (
        <LibraryHeader
          storage={storage}
          count={
            totalItems > 0 && (
              <>
                {itemCount(totalItems)}
                {totalPages > 1 && ` · página ${page} de ${totalPages}`}
              </>
            )
          }
        />
      ) : (
        <ShelfPageHeader
          label={shelf ? "Sua prateleira" : showAll ? "Estante inteira" : "Por tipo"}
          name={shelf ? shelf.name : typeFilter ? typePluralLabel[typeFilter] : "Todos os itens"}
          total={totalItems}
          shelf={
            shelf
              ? {
                  id: shelf.id,
                  name: shelf.name,
                  description: shelf.description,
                  color: shelf.color,
                  bookIds: shelfBookIds,
                }
              : undefined
          }
        />
      )}

      {filterBar}

      {books.length === 0 ? (
        emptyState
      ) : (
        <LibraryBooks
          books={books}
          view={view}
          page={page}
          shelvesByBook={shelvesByBook(books, shelfSummaries)}
        />
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={LIBRARY_PAGE_SIZE}
        params={linkParams}
      />

      {shelf && <DeleteShelfForm shelf={shelf} />}
    </div>
  );
}
