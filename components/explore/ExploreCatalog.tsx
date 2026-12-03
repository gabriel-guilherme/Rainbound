import Link from "next/link";

import Pagination from "@/components/library/Pagination";
import {
  buildExploreHref,
  EXPLORE_EMPTY_TEXT,
  EXPLORE_LISTS,
  EXPLORE_PAGE_SIZE,
  type ExploreParams,
} from "@/lib/works/rules";
import { listExploreWorks } from "@/lib/works/lists";

import CatalogFilters from "./CatalogFilters";
import ExploreCardGrid from "./ExploreCardGrid";

/*
 * Aba "Todas as obras" (?aba=todas): a grade inteira com ordem, nota
 * mínima, "esconder as que já tenho" (CatalogFilters), busca e paginação.
 */
export default async function ExploreCatalog({ viewerId, params }: { viewerId: string; params: ExploreParams }) {
  const { items, total } = await listExploreWorks(viewerId, { ...params, list: "todas" });
  const totalPages = Math.ceil(total / EXPLORE_PAGE_SIZE);
  const filtered = params.query !== "" || params.minRating !== null || params.hideMine || params.type !== null;

  return (
    <section aria-labelledby="catalogo" className="flex flex-col gap-5">
      <h2 id="catalogo" className="sr-only">
        {EXPLORE_LISTS.todas.title}
      </h2>

      <CatalogFilters params={params} />

      <p aria-live="polite" className="text-sm text-contrast/70">
        {total} {total === 1 ? "obra" : "obras"}
        {params.query && ` para “${params.query}”`}
      </p>

      {items.length === 0 ? (
        <p className="bg-primary px-5 py-4 text-sm text-contrast/75">
          {filtered ? (
            <>
              Nenhuma obra com esses filtros.{" "}
              <Link href={buildExploreHref({ tab: "todas" })} className="text-danger hover:underline">
                Limpar filtros
              </Link>
            </>
          ) : (
            EXPLORE_EMPTY_TEXT
          )}
        </p>
      ) : (
        <ExploreCardGrid items={items} />
      )}

      <Pagination
        page={params.page}
        totalPages={totalPages}
        totalItems={total}
        pageSize={EXPLORE_PAGE_SIZE}
        hrefFor={(page) => buildExploreHref({ ...params, page })}
        label="Páginas das obras"
      />
    </section>
  );
}
