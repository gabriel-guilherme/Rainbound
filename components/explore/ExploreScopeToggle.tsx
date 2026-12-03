import Link from "next/link";

import { buildExploreHref, type ExploreParams, type ExploreScope } from "@/lib/works/params";

const OPTIONS: { scope: ExploreScope; label: string }[] = [
  { scope: "todos", label: "Todo mundo" },
  { scope: "seguindo", label: "Só quem eu sigo" },
];

/* Rankings: contar todo mundo ou só quem a pessoa segue (`?quem=seguindo`). */
export default function ExploreScopeToggle({ params }: { params: ExploreParams }) {
  return (
    <nav aria-label="De quem contar" className="flex w-full ring-1 ring-inset ring-contrast/20 sm:w-auto">
      {OPTIONS.map((option) => {
        const active = params.scope === option.scope;

        return (
          <Link
            key={option.scope}
            href={buildExploreHref({ ...params, scope: option.scope, page: 1 })}
            scroll={false}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 flex-1 items-center justify-center px-3.5 text-sm transition-colors sm:flex-none ${
              active ? "bg-interaction font-semibold text-darkest" : "text-contrast/80 hover:bg-primary hover:text-contrast"
            }`}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}
