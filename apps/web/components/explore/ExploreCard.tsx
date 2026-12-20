import Image from "next/image";
import Link from "next/link";

import StatusBadge from "@/components/books/StatusBadge";
import { DEFAULT_COVER, typeLabel } from "@rainbound/core/books/labels";
import { itemHref, seriesLabel } from "@rainbound/core/works/rules";
import type { ExploreItem } from "@rainbound/core/works/server/works";

import ExploreStats from "./ExploreStats";
import { formatCreators } from "@rainbound/core/books/creators";

/*
 * Obra ou série no Explorar: capa (abre a página dela), nome, autor e os
 * números de todo mundo. `stat` troca a linha de leitores e nota pelo
 * número da lista ("5 terminaram"). Se quem vê tem a obra, um selo mostra
 * o status (na série, "Na estante").
 */
export default function ExploreCard({
  item,
  stat,
  eager = false,
}: {
  item: ExploreItem;
  stat?: string;
  /* Primeira fileira de uma grade no topo da página: a capa pode ser a maior imagem da tela (LCP). */
  eager?: boolean;
}) {
  return (
    <article className="flex flex-col gap-2">
      <Link
        href={itemHref(item)}
        aria-label={`Abrir ${item.title}`}
        className="group/cover relative block aspect-[7/10] w-full"
      >
        <Image
          src={item.coverUrl || DEFAULT_COVER}
          alt=""
          fill
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 160px"
          loading={eager ? "eager" : "lazy"}
          className="object-cover shadow-cover transition-transform duration-300 group-hover/cover:-translate-y-1.5"
        />

        {/* O mesmo selo de status das capas da estante (BookPoster); na série, sem bolinha. */}
        {item.mine && (
          <StatusBadge status={item.mine.status} label={item.mine.label} className="absolute right-2 top-2" />
        )}
      </Link>

      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-contrast" title={item.title}>
          <Link href={itemHref(item)} className="hover:underline">
            {item.title}
          </Link>
        </h3>
        <p data-scroll-anchor className="truncate text-xs text-contrast/65">
          {[formatCreators(item.creator), item.kind === "series" ? seriesLabel(item.totalVolumes) : typeLabel[item.type]]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {stat ? <p className="mt-1 text-xs text-contrast/80">{stat}</p> : <ExploreStats item={item} />}
      </div>
    </article>
  );
}
