
import EmptyNote from "@/components/common/EmptyNote";
import BackLink from "@/components/common/BackLink";
import Pagination from "@/components/library/Pagination";
import { EXPLORE_EMPTY_TEXT, EXPLORE_LISTS, EXPLORE_PAGE_SIZE, listStat, plural } from "@/lib/works/rules";
import { buildExploreHref, type ExploreParams } from "@/lib/works/params";
import { listExploreWorks } from "@/lib/works/lists";
import { findShelfTag } from "@/lib/works/shelves";

import ExploreCardGrid from "./ExploreCardGrid";

/*
 * Grade da Vitrine: o "Ver tudo" de uma lista (?lista=), a busca (?q=) ou
 * uma prateleira (?prateleira=). Busca e prateleira na ordem de "Mais
 * lidas"; na prateleira, conta quem pôs a obra nela.
 */
export default async function ExploreListGrid({ viewerId, params }: { viewerId: string | null; params: ExploreParams }) {
  const list = params.list ?? "mais-lidas";
  const shelf = params.shelf ? await findShelfTag(params.shelf) : null;
  const { items, total } = await listExploreWorks(viewerId, {
    ...params,
    list,
    mode: params.view,
    shelfIds: params.shelf ? (shelf?.shelfIds ?? []) : undefined,
  });
  const totalPages = Math.ceil(total / EXPLORE_PAGE_SIZE);
  const heading = shelf
    ? `Prateleira “${shelf.label}”`
    : params.shelf
      ? "Prateleira"
      : params.query
        ? `Resultados para “${params.query}”`
        : EXPLORE_LISTS[list].title;
  const hint = shelf
    ? `As obras que mais aparecem nas prateleiras com esse nome (${shelf.people} pessoas).`
    : params.query
      ? null
      : EXPLORE_LISTS[list].hint;
  const statFor = (item: (typeof items)[number]) =>
    shelf
      ? `Na prateleira de ${plural(item.readers, "pessoa", "pessoas")}`
      : params.query || list === "todas"
        ? undefined
        : listStat(list, item);

  return (
    <section aria-labelledby="grade" aria-live="polite" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="grade" className="title-shelf text-3xl text-contrast">
            {heading}
          </h2>
          {hint && <p className="text-xs text-contrast/65">{hint}</p>}
        </div>
        <BackLink href={buildExploreHref({ type: params.type, view: params.view })}>Vitrine</BackLink>
      </div>

      {items.length === 0 ? (
        <EmptyNote>
          {params.shelf
            ? "Nenhuma obra nessa prateleira por enquanto."
            : params.query
              ? `Nenhuma obra encontrada para “${params.query}”.`
              : EXPLORE_EMPTY_TEXT}
        </EmptyNote>
      ) : (
        <ExploreCardGrid items={items} statFor={statFor} />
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
