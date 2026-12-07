import Link from "next/link";

import CollapsibleFilters from "@/components/common/CollapsibleFilters";

import EmptyNote from "@/components/common/EmptyNote";
import Pagination from "@/components/library/Pagination";
import { EXPLORE_EMPTY_TEXT, EXPLORE_LISTS, EXPLORE_PAGE_SIZE, plural } from "@/lib/works/rules";
import { buildExploreHref, catalogMode, type ExploreParams } from "@/lib/works/params";
import { listExploreWorks } from "@/lib/works/lists";

import CatalogFilters from "./CatalogFilters";
import ExploreCardGrid from "./ExploreCardGrid";

/*
 * Catálogo (?aba=catalogo): a exceção que mostra tudo junto. Em "Tudo",
 * obras soltas e séries numa grade só; "Obras" (volumes inclusive) e
 * "Séries" separam. Com ordem, nota mínima, "esconder as que já tenho"
 * (CatalogFilters, que dá para esconder: CollapsibleFilters), busca e
 * paginação.
 */
export default async function ExploreCatalog({ viewerId, params }: { viewerId: string | null; params: ExploreParams }) {
  const { items, total } = await listExploreWorks(viewerId, {
    ...params,
    list: "todas",
    mode: catalogMode(params.kind),
  });
  const totalPages = Math.ceil(total / EXPLORE_PAGE_SIZE);
  const filtered =
    params.query !== "" || params.minRating !== null || params.hideMine || params.type !== null || params.kind !== null;
  const activeFilters = [params.kind !== null, params.sort !== "az", params.minRating !== null, params.hideMine].filter(Boolean).length;

  return (
    <section aria-labelledby="catalogo" className="flex flex-col gap-5">
      <h2 id="catalogo" className="sr-only">
        {EXPLORE_LISTS.todas.title}
      </h2>

      <CollapsibleFilters active={activeFilters}>
        <CatalogFilters params={params} guest={!viewerId} />
      </CollapsibleFilters>

      <p aria-live="polite" className="text-sm text-contrast/70">
        {params.kind === "series"
          ? plural(total, "série", "séries")
          : params.kind === "obras"
            ? plural(total, "obra", "obras")
            : plural(total, "título", "títulos")}
        {params.query && ` para “${params.query}”`}
      </p>

      {items.length === 0 ? (
        <EmptyNote>
          {filtered ? (
            <>
              Nenhuma obra com esses filtros.{" "}
              <Link href={buildExploreHref({ tab: "catalogo" })} className="text-danger hover:underline">
                Limpar filtros
              </Link>
            </>
          ) : (
            EXPLORE_EMPTY_TEXT
          )}
        </EmptyNote>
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
