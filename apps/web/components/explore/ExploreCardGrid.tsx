import type { CSSProperties } from "react";

import { itemKey } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";

import ExploreCard from "./ExploreCard";

/* Cartões da primeira fileira no desktop (6 colunas), carregados já: estão no topo da página. */
const EAGER_CARDS = 6;

/*
 * Grade de cartões do Explorar ("Ver tudo", prateleira, busca, Catálogo).
 * `statFor` troca a linha de leitores e nota pelo número da lista. Os
 * cartões descem em sequência ao carregar (.shelf-item-in).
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
      {items.map((item, index) => (
        <li key={itemKey(item)} className="shelf-item-in" style={{ "--i": Math.min(index, 24) } as CSSProperties}>
          <ExploreCard item={item} stat={statFor?.(item)} eager={index < EAGER_CARDS} />
        </li>
      ))}
    </ul>
  );
}
