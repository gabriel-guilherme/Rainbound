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
import { getStorageUsage } from "@/lib/books/quota";
import { contentTypeFromParam, isReadingStatus, typeParam, typePluralLabel } from "@/lib/books/labels";
import { isSortOption } from "@/lib/preferences/rules";
import { getUserPreferences } from "@/lib/preferences/server";
import {
  ALL_BOOKS_PARAM,
  ALL_STATUS_PARAM,
  buildLibraryHref,
  HIDE_SERIES_PARAM,
  isLibraryView,
  SHOW_SERIES_PARAM,
  LIBRARY_PAGE_SIZE,
  parsePageParam,
} from "@/lib/books/library";
import {
  buildLibraryWhere,
  countLibraryBooks,
  getAllLibraryBooks,
  getLibraryPageBooks,
} from "@/lib/books/libraryServer";
import { countUserSeries } from "@/lib/series/server";
import { buildShelfGroups } from "@/lib/shelves/groups";
import { getShelfBookIds, getUserShelves, shelvesByBook } from "@/lib/shelves/server";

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
  const { id: userId } = await requireApprovedUser();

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
  const [{ library: saved }, shelves, seriesCount] = await Promise.all([
    getUserPreferences(userId),
    getUserShelves(userId),
    countUserSeries(userId),
  ]);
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

  const where = buildLibraryWhere({
    userId,
    q,
    status: statusFilter,
    hideSeries,
    type: typeFilter,
    shelfId: shelf?.id,
  });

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
    const [books, storage] = await Promise.all([
      getAllLibraryBooks(where, sort),
      getStorageUsage(userId),
    ]);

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

  const [totalItems, storage] = await Promise.all([
    countLibraryBooks(where),
    isMain ? getStorageUsage(userId) : null,
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / LIBRARY_PAGE_SIZE));

  /* Página além da última (ex.: depois de um filtro) leva à última. */
  if (page > totalPages) {
    redirect(buildLibraryHref({ ...linkParams, page: totalPages }));
  }

  /* Prateleira sua: os ids de todos os livros dela, para o formulário de editar. */
  const [books, shelfBookIds] = await Promise.all([
    getLibraryPageBooks(where, sort, page),
    shelf ? getShelfBookIds(shelf.id) : [],
  ]);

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
