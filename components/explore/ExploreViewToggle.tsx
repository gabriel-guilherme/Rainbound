import Link from "next/link";

import { buildExploreHref, EXPLORE_VIEWS, type ExploreParams } from "@/lib/works/params";

/*
 * Vitrine e rankings em duas versões (?ver=series): obras (volumes
 * inclusive, comparados com as obras soltas) ou séries inteiras.
 */
export default function ExploreViewToggle({ params }: { params: ExploreParams }) {
  return (
    <nav aria-label="Ver obras ou séries" className="flex shrink-0 ring-1 ring-inset ring-contrast/20">
      {EXPLORE_VIEWS.map((view) => {
        const active = params.view === view.id;

        return (
          <Link
            key={view.id}
            href={buildExploreHref({ ...params, view: view.id, list: null, page: 1 })}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-10 flex-1 items-center justify-center px-4 text-sm transition-colors sm:flex-none ${
              active ? "bg-contrast font-semibold text-primary" : "text-contrast/80 hover:bg-primary hover:text-contrast"
            }`}
          >
            {view.label}
          </Link>
        );
      })}
    </nav>
  );
}
