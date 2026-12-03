import Link from "next/link";

import SearchInput from "@/components/library/SearchInput";
import { ContentType } from "@/generated/prisma/enums";
import { typePluralLabel, typeParam } from "@/lib/books/labels";
import { buildExploreHref, type ExploreParams } from "@/lib/works/params";

/*
 * Filtro por tipo e busca do Explorar. Tudo por link e formulário GET:
 * a página é renderizada no servidor com os parâmetros da URL.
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

      {withSearch && (
        <form action="/explorar" className="flex w-full gap-2 sm:w-64 sm:shrink-0 lg:w-72">
          {params.tab !== "obras" && <input type="hidden" name="aba" value={params.tab} />}
          {params.list && <input type="hidden" name="lista" value={params.list} />}
          {params.tab !== "catalogo" && params.view === "series" && <input type="hidden" name="ver" value="series" />}
          {params.shelf && <input type="hidden" name="prateleira" value={params.shelf} />}
          {params.type && <input type="hidden" name="tipo" value={typeParam[params.type]} />}
          {params.tab === "catalogo" && params.sort !== "az" && <input type="hidden" name="ordem" value={params.sort} />}
          {params.tab === "catalogo" && params.kind && <input type="hidden" name="mostrar" value={params.kind} />}
          {params.tab === "catalogo" && params.minRating && <input type="hidden" name="nota" value={params.minRating} />}
          {params.tab === "catalogo" && params.hideMine && <input type="hidden" name="esconder" value="minhas" />}
          <SearchInput q={params.query} />
        </form>
      )}
    </div>
  );
}
