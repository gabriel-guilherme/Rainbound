import type { ExploreItem } from "@/lib/works/server";

import ExploreCard from "./ExploreCard";

/*
 * Grade de cartões do Explorar ("Ver tudo", prateleira, busca, Todas as
 * obras). `statFor` troca a linha de leitores e nota pelo número da lista.
 */
export default function ExploreCardGrid({
  items,
  statFor,
}: {
  items: ExploreItem[];
  statFor?: (item: ExploreItem) => string | undefined;
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
      {items.map((item) => (
        <li key={item.id}>
          <ExploreCard item={item} stat={statFor?.(item)} />
        </li>
      ))}
    </ul>
  );
}
