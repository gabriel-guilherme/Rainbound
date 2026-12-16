import Link from "next/link";

import { typeLabel } from "@rainbound/core/books/labels";
import { formatCreators } from "@rainbound/core/books/creators";
import { itemHref, itemKey } from "@rainbound/core/works/rules";

import CoverThumb from "./parts/CoverThumb";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadSuggestionsData } from "@rainbound/core/widgets/suggestions";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Para você": o "quem leu também leu" do Explorar a partir dos livros que
 * a pessoa avaliou melhor (4 ou 5 estrelas, ligados a uma obra). Volume de
 * série parte da série inteira. Junta as listas, soma as pessoas em comum
 * e tira o que a pessoa já tem. Só para o dono (fora do catálogo do perfil).
 */
export default async function Suggestions({ variant, look, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const { items, hasSources } = await loadWidgetData<typeof loadSuggestionsData>("suggestions", { variant, look, owner, isOwner });

  return (
    <WidgetCard title="Para você" action={{ href: "/explorar", label: "Explorar" }}>
      {items.length === 0 ? (
        <p className="text-sm text-contrast/60">
          {!hasSources
            ? "Avalie com 4 ou 5 estrelas alguns livros ligados ao Explorar para receber sugestões."
            : "Ainda sem sugestões: poucas pessoas leram o mesmo que você."}
        </p>
      ) : variant === "wide" ? (
        <ul className={`${HORIZONTAL_SCROLL} gap-4`}>
          {items.map((item) => (
            <li key={itemKey(item)} className="w-24 shrink-0">
              <Link href={itemHref(item)} className="group block">
                <CoverThumb
                  coverUrl={item.coverUrl}
                  width={96}
                  className="shadow-[0_10px_16px_-10px_rgb(0_0_0/0.8)] transition-transform group-hover:-translate-y-1"
                />
                <span className="mt-2 block truncate text-sm font-medium group-hover:text-danger">{item.title}</span>
                <span className="block truncate text-xs text-contrast/50">{sharedLabel(item.shared)}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul className={`${VERTICAL_SCROLL} flex flex-col`}>
          {items.map((item) => (
            <li key={itemKey(item)} className="border-t border-contrast/10 first:border-t-0">
              <Link href={itemHref(item)} className="group grid grid-cols-[36px_minmax(0,1fr)] items-center gap-3 py-2.5">
                <CoverThumb coverUrl={item.coverUrl} width={36} />
                <span className="min-w-0">
                  <span className="block truncate font-medium group-hover:text-danger">{item.title}</span>
                  <span className="block truncate text-xs text-contrast/55">
                    {formatCreators(item.creator) || typeLabel[item.type]} · {sharedLabel(item.shared)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

/* Pessoas que leram o mesmo que você e também têm este. */
function sharedLabel(shared: number) {
  return `${shared} ${shared === 1 ? "leitor" : "leitores"} em comum`;
}
