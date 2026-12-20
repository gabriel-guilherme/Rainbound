import Link from "next/link";
import { Plus } from "lucide-react";
import { redirect } from "next/navigation";

import LibraryFrame from "@/components/library/LibraryFrame";
import PageStepper from "@/components/library/PageStepper";
import SeriesShelfList from "@/components/library/SeriesShelfList";
import ShelfActions from "@/components/library/ShelfActions";
import { apiRequest } from "@/lib/api/server";
import { ALL_STATUS_PARAM, buildLibraryHref } from "@rainbound/core/books/library";
import { filterSeries, SERIES_PAGE_SIZE } from "@rainbound/core/series/rules";
import type { SeriesSummary as SeriesShelfItem } from "@rainbound/core/series/contracts";

import type { LibraryViewProps } from "./shared";

/* A aba de séries (?tipo=series): as séries da pessoa, com a busca e o status da estante, paginadas. */
export default async function SeriesShelfView({ state, chrome }: LibraryViewProps) {
  const { linkParams, page } = state;

  const allSeries = state.hasSeries ? await apiRequest<SeriesShelfItem[]>("/v1/series") : [];
  const found = filterSeries(allSeries, { q: state.q, status: state.status });
  const totalPages = Math.max(1, Math.ceil(found.length / SERIES_PAGE_SIZE));

  if (page > totalPages) {
    redirect(buildLibraryHref({ ...linkParams, page: totalPages }));
  }

  const shown = found.slice((page - 1) * SERIES_PAGE_SIZE, page * SERIES_PAGE_SIZE);
  const count = `${found.length} ${found.length === 1 ? "série" : "séries"}`;

  return (
    <LibraryFrame
      storage={chrome.storage}
      count={count}
      tabs={chrome.tabs}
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
      filterBar={chrome.filterBar(`Ver ${count}`)}
    >
      <SeriesShelfList
        series={shown}
        hasAny={allSeries.length > 0}
        clearFiltersHref={buildLibraryHref({ ...linkParams, q: undefined, status: ALL_STATUS_PARAM })}
      />
      <PageStepper
        page={page}
        totalPages={totalPages}
        hrefFor={(target) => buildLibraryHref({ ...linkParams, page: target })}
        label="Páginas das séries"
      />
    </LibraryFrame>
  );
}
