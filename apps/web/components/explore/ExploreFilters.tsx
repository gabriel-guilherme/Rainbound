import Link from "next/link";

import { ContentType } from "@rainbound/db/enums";
import { typePluralLabel } from "@rainbound/core/books/labels";
import { buildExploreHref, type ExploreParams } from "@rainbound/core/works/params";

import ExploreSearch from "./ExploreSearch";

/*
 * Filtro por tipo e busca do Explorar. O tipo é por link; a busca troca a
 * URL sem recarregar (ExploreSearch). A página é renderizada no servidor
 * com os parâmetros da URL.
 */
export default function ExploreFilters({ params, withSearch }: { params: ExploreParams; withSearch: boolean }) {
  const types: (ContentType | null)[] = [null, ...Object.values(ContentType)];

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <nav aria-label="Filtrar por tipo" className="scrollbar-none flex min-w-0 gap-1 overflow-x-auto sm:flex-1">
        {types.map((type) => {
          const active = params.type === type;

          return (
            <Link
              key={type ?? "tudo"}
              href={buildExploreHref({ ...params, type, page: 1 })}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 px-2.5 py-1 text-xs font-medium uppercase tracking-widest transition-colors ${
                active
                  ? "bg-contrast text-primary"
                  : "text-contrast/70 ring-1 ring-inset ring-contrast/15 hover:bg-primary hover:text-contrast"
              }`}
            >
              {type ? typePluralLabel[type] : "Tudo"}
            </Link>
          );
        })}
      </nav>

      {withSearch && <ExploreSearch params={params} />}
    </div>
  );
}
