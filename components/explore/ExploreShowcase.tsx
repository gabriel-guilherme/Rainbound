import Link from "next/link";

import EmptyNote from "@/components/common/EmptyNote";
import { EXPLORE_EMPTY_TEXT, EXPLORE_LISTS, plural } from "@/lib/works/rules";
import { buildExploreHref, showcaseSectionId, type ExploreParams } from "@/lib/works/params";
import { getExploreShowcase, listExploreWorks } from "@/lib/works/lists";
import { getShelfTags } from "@/lib/works/shelves";

import ExploreHero from "./ExploreHero";
import ExploreRow from "./ExploreRow";
import SectionJumpNav from "./SectionJumpNav";
import ShelfTags from "./ShelfTags";

/*
 * Aba Vitrine do Explorar, de obras ou de séries (?ver=series): os atalhos
 * "Ir para", o destaque (um slide por fileira, passa sozinho), as fileiras
 * por lista, os nomes de prateleira mais usados e, no fim, o convite para
 * o Catálogo.
 */
export default async function ExploreShowcase({ viewerId, params }: { viewerId: string | null; params: ExploreParams }) {
  const [{ slides, rows }, shelfTags, all] = await Promise.all([
    getExploreShowcase(viewerId, params.type, params.view),
    getShelfTags(params.type),
    listExploreWorks(viewerId, { list: "todas", type: params.type, mode: "misto", pageSize: 1 }),
  ]);

  if (slides.length === 0) {
    return <EmptyNote>{EXPLORE_EMPTY_TEXT}</EmptyNote>;
  }

  /* Atalhos "Ir para": só as seções que apareceram. */
  const sections = [
    ...rows.map((row) => ({ id: showcaseSectionId(row.list), label: EXPLORE_LISTS[row.list].title })),
    ...(shelfTags.length > 0 ? [{ id: showcaseSectionId("prateleiras"), label: "Por prateleira" }] : []),
  ];

  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-2">
        {sections.length > 1 && <SectionJumpNav sections={sections} />}
        <ExploreHero slides={slides} guest={!viewerId} />
      </div>

      {rows.map((row) => (
        <ExploreRow
          key={row.list}
          list={row.list}
          items={row.items}
          href={buildExploreHref({ list: row.list, type: params.type, view: params.view })}
        />
      ))}

      {shelfTags.length > 0 && (
        <section
          id={showcaseSectionId("prateleiras")}
          aria-labelledby="por-prateleira"
          className="flex scroll-mt-28 flex-col gap-3 sm:scroll-mt-32"
        >
          <div>
            <h2 id="por-prateleira" className="title-shelf text-3xl text-contrast">
              Por prateleira
            </h2>
            <p className="text-xs text-contrast/65">
              Os nomes de prateleira que mais gente usa. Ninguém aparece pelo nome.
            </p>
          </div>
          <ShelfTags tags={shelfTags} />
        </section>
      )}

      {/* Fim da vitrine: convite para a aba com todas as obras e os filtros. */}
      <section
        aria-labelledby="todas-as-obras"
        className="flex flex-col items-start gap-4 border-t border-contrast/10 pt-8 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h2 id="todas-as-obras" className="title-shelf text-3xl text-contrast">
            {EXPLORE_LISTS.todas.title}
          </h2>
          <p className="text-xs text-contrast/65">
            {plural(all.total, "título", "títulos")} no Rainbound, obras e séries juntas, com filtros por ordem,
            nota e o que você ainda não tem.
          </p>
        </div>

        <Link
          href={buildExploreHref({ tab: "catalogo", type: params.type })}
          className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 max-sm:w-full"
        >
          Abrir o catálogo
        </Link>
      </section>
    </div>
  );
}
