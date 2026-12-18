import Link from "next/link";
import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { requireApprovedUser } from "@/lib/auth/session";

import { FilterBar } from "@/components/library/FilterBar";
import LibraryBooks from "@/components/library/LibraryBooks";
import LibraryEmptyState from "@/components/library/LibraryEmptyState";
import LibraryFrame from "@/components/library/LibraryFrame";
import PageStepper from "@/components/library/PageStepper";
import PagedBookcase from "@/components/library/PagedBookcase";
import ShelfActions from "@/components/library/ShelfActions";
import ShelvesInvite from "@/components/library/ShelvesInvite";
import LibrarySelectionProvider from "@/components/library/selection/LibrarySelection";
import ShelfTabs from "@/components/library/ShelfTabs";
import ShelfSections from "@/components/library/ShelfSections";
import ShelvesToggle from "@/components/library/ShelvesToggle";
import SeriesShelfList from "@/components/library/SeriesShelfList";
import ViewToggle from "@/components/library/ViewToggle";
import DeleteShelfForm from "@/components/shelves/DeleteShelfForm";
import { contentTypeFromParam, isReadingStatus, typeParam } from "@rainbound/core/books/labels";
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
  SERIES_SHELF_PARAM,
} from "@rainbound/core/books/library";
import { toSpineBook } from "@rainbound/core/books/spine";
import { filterSeries, SERIES_PAGE_SIZE } from "@rainbound/core/series/rules";
import {
  ALL_SHELVES_TAB,
  buildShelfGroups,
  buildShelfTabs,
  type SeriesShelfItem,
} from "@rainbound/core/shelves/groups";
import { ownShelfKey, SERIES_SHELF_KEY, shelvesByBook, typeShelfKey } from "@rainbound/core/shelves/rules";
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
  const { library: saved, shelves, seriesCount, typeCounts } = await apiRequest<Awaited<ReturnType<typeof getLibraryContext>>>(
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
  /* A prateleira de séries (?tipo=series): as séries, com a busca e o status da estante. */
  const isSeriesShelf = !shelf && tipo === SERIES_SHELF_PARAM;
  /* A estante em si (sem prateleira aberta): separada por prateleiras ou tudo junto. */
  const isMain = !shelf && !typeFilter && !showAll && !isSeriesShelf;
  /*
   * Visão por prateleiras ("Prateleiras" ligado): só as que a pessoa criou
   * (tipos e séries ficam nas abas). Sem nenhuma, o convite para criar a
   * primeira, no lugar das obras.
   */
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
    tipo: shelf
      ? undefined
      : typeFilter
        ? typeParam[typeFilter]
        : showAll
          ? ALL_BOOKS_PARAM
          : isSeriesShelf
            ? SERIES_SHELF_PARAM
            : undefined,
    prateleira: shelf?.id,
  };

  const getSeries = () => apiRequest<SeriesShelfItem[]>("/v1/series");

  /* "50 itens" no cabeçalho de Todas: leva à estante inteira, sem prateleiras. */
  const allItemsLink = (total: number) =>
    total > 0 && (
      <Link
        href={buildLibraryHref({ ...linkParams, tipo: ALL_BOOKS_PARAM })}
        className="underline-offset-4 transition-colors hover:text-contrast hover:underline"
      >
        {itemCount(total)}
      </Link>
    );

  /* Prateleiras da pessoa para a seleção em massa ("Colocar em..."). */
  const shelfOptions = shelves.map(({ id, name }) => ({ id, name }));

  /*
   * Abas das prateleiras, no lugar de uma página separada para cada uma:
   * o cabeçalho "Minha estante" fica e só o que vem embaixo troca.
   * `typeCounts` pode faltar enquanto a API não é a nova (abas de todos os tipos).
   */
  const shelfTabs = (
    <ShelfTabs
      tabs={buildShelfTabs({
        typeCounts,
        seriesCount,
        layout: saved.shelfLayout,
        linkParams,
        current: shelf
          ? ownShelfKey(shelf.id)
          : typeFilter
            ? typeShelfKey(typeFilter)
            : isSeriesShelf
              ? SERIES_SHELF_KEY
              : ALL_SHELVES_TAB,
        openShelf: shelf ? { id: shelf.id, name: shelf.name, count: shelf.count } : undefined,
      })}
      aside={isSeriesShelf ? undefined : (
        <ViewToggle view={view} params={{ ...linkParams, page: isOverview ? undefined : page }} />
      )}
    />
  );

  /* Na aba de séries não há "Sem séries", ordem nem lombadas/capas. */
  /*
   * Lombadas/capas: na linha das abas (computador) e na gaveta de filtros
   * (celular). A aba de séries não tem.
   */
  const viewToggle = isSeriesShelf ? undefined : (
    <ViewToggle view={view} params={{ ...linkParams, page: isOverview ? undefined : page }} variant="tiles" />
  );

  /*
   * `resultLabel`: o botão da gaveta do celular ("Ver 12 livros"). "Agrupar
   * por prateleira" só na aba Todas; "Selecionar" aparece sozinho onde há
   * a seleção (LibrarySelectionProvider).
   */
  const renderFilterBar = (resultLabel: string) => (
    <FilterBar
      q={q}
      status={statusFilter}
      hideSeries={hasSeries && !isSeriesShelf ? hideSeries : undefined}
      sort={sort}
      showSort={!isSeriesShelf}
      marker={view === "spines" || isSeriesShelf ? "ribbon" : "dot"}
      groupToggle={
        isMain
          ? {
              bar: <ShelvesToggle enabled={saved.shelves} variant="bar" />,
              sheet: <ShelvesToggle enabled={saved.shelves} variant="sheet" />,
            }
          : undefined
      }
      viewToggle={viewToggle}
      resultLabel={resultLabel}
    />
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

  /* ---- Visão por prateleiras, sem prateleira nenhuma: só o convite ---- */

  if (isOverview && shelves.length === 0) {
    const storage = await getStorage();
    const total = typeCounts ? Object.values(typeCounts).reduce((sum, count) => sum + count, 0) : 0;

    return (
      <LibraryFrame storage={storage} count={allItemsLink(total)} tabs={shelfTabs} filterBar={renderFilterBar("Pronto")}>
        <ShelvesInvite />
      </LibraryFrame>
    );
  }

  /* ---- Visão por prateleiras ---- */

  if (isOverview) {
    const [{ books }, storage] = await Promise.all([listBooks({ all: true }), getStorage()]);

    /* As prateleiras da pessoa, na ordem salva pelas setas. */
    const allGroups = buildShelfGroups({
      books,
      shelves: shelfSummaries,
      layout: saved.shelfLayout,
      linkParams,
      isFiltered,
    });

    /*
     * Aparecem as que têm livros e as vazias (com o convite para colocar
     * livros, menos com filtro). Minimizadas mostram só o cabeçalho.
     */
    const visibleGroups = allGroups.filter((group) => group.total > 0 || group.emptyShelf);

    /* Livros na tela (o mesmo pode estar em várias prateleiras), para "Marcar todos". */
    const shownBookIds = [...new Set(visibleGroups.flatMap((group) => group.books.map((book) => book.id)))];

    return (
      <LibrarySelectionProvider pageBookIds={shownBookIds} shelves={shelfOptions} openShelfId={null}>
        <LibraryFrame
          storage={storage}
          count={allItemsLink(books.length)}
          tabs={shelfTabs}
          filterBar={renderFilterBar(`Ver ${itemCount(books.length)}`)}
        >
          {books.length === 0 && isFiltered ? (
            emptyState
          ) : (
            <>
              {books.length === 0 && emptyState}
              <ShelfSections
                groups={visibleGroups}
                order={allGroups.map((group) => group.key)}
                collapsed={saved.shelfLayout.collapsed}
                view={view}
                shelvesByBook={shelvesByBook(books, shelfSummaries)}
              />
            </>
          )}
        </LibraryFrame>
      </LibrarySelectionProvider>
    );
  }

  /* ---- A prateleira de séries, com paginação ---- */

  if (isSeriesShelf) {
    const allSeries = hasSeries ? await getSeries() : [];
    const found = filterSeries(allSeries, { q, status: statusFilter });
    const totalPages = Math.max(1, Math.ceil(found.length / SERIES_PAGE_SIZE));

    if (page > totalPages) {
      redirect(buildLibraryHref({ ...linkParams, page: totalPages }));
    }

    const pageHref = (target: number) => buildLibraryHref({ ...linkParams, page: target });
    const shown = found.slice((page - 1) * SERIES_PAGE_SIZE, page * SERIES_PAGE_SIZE);
    const storage = await getStorage();

    const seriesCount = `${found.length} ${found.length === 1 ? "série" : "séries"}`;

    return (
      <LibraryFrame
        storage={storage}
        count={seriesCount}
        tabs={shelfTabs}
        actions={
          <ShelfActions
            actions={
              <Link
                href="/library/new?modo=serie"
                data-tour="series-new"
                className="btn-shelf bg-danger py-1.5 text-base text-primary hover:bg-contrast max-sm:flex-1"
              >
                <Plus size={18} aria-hidden="true" />
                Nova série
              </Link>
            }
          />
        }
        filterBar={renderFilterBar(`Ver ${seriesCount}`)}
      >
        <SeriesShelfList
          series={shown}
          hasAny={allSeries.length > 0}
          clearFiltersHref={buildLibraryHref({ ...linkParams, q: undefined, status: ALL_STATUS_PARAM })}
        />
        <PageStepper page={page} totalPages={totalPages} hrefFor={pageHref} label="Páginas das séries" />
      </LibraryFrame>
    );
  }

  /* ---- Uma prateleira aberta (ou a estante inteira), com paginação ---- */

  /*
   * Lombadas: todos os livros, paginados no navegador por fileiras cheias
   * (PagedBookcase, que mede quantos cabem). Capas: 48 por página, que já
   * fecham as fileiras da grade.
   */
  const bySpineRows = view === "spines";

  /* Prateleira sua: os ids de todos os livros dela, para o formulário de editar. */
  const [{ books, total: totalItems }, storage, shelfBookIds] = await Promise.all([
    listBooks(bySpineRows ? { all: true } : { page }),
    getStorage(),
    shelf ? apiRequest<number[]>(`/v1/shelves/${shelf.id}/book-ids`) : [],
  ]);
  const totalPages = Math.max(1, Math.ceil(totalItems / LIBRARY_PAGE_SIZE));
  const pageHref = (target: number) => buildLibraryHref({ ...linkParams, page: target });

  /* Página além da última (ex.: depois de um filtro) leva à última (nas lombadas, quem ajusta é o navegador). */
  if (!bySpineRows && page > totalPages) {
    redirect(buildLibraryHref({ ...linkParams, page: totalPages }));
  }

  return (
    <LibrarySelectionProvider
      pageBookIds={books.map((book) => book.id)}
      shelves={shelfOptions}
      openShelfId={shelf?.id ?? null}
    >
      <LibraryFrame
        storage={storage}
        count={itemCount(totalItems)}
        tabs={shelfTabs}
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
        filterBar={renderFilterBar(`Ver ${itemCount(totalItems)}`)}
      >
        {books.length === 0 ? (
          emptyState
        ) : bySpineRows ? (
          <PagedBookcase
            books={books.map(toSpineBook)}
            shelvesByBook={shelvesByBook(books, shelfSummaries)}
            params={linkParams}
          />
        ) : (
          <>
            <LibraryBooks books={books} />
            <PageStepper page={page} totalPages={totalPages} hrefFor={pageHref} />
          </>
        )}

        {shelf && <DeleteShelfForm shelf={shelf} />}
      </LibraryFrame>
    </LibrarySelectionProvider>
  );
}
