import Image from "next/image";
import Link from "next/link";

import { DEFAULT_COVER, statusColor, typeLabel } from "@/lib/books/labels";
import { itemHref, seriesLabel } from "@/lib/works/rules";
import type { ExploreItem } from "@/lib/works/server";

import ExploreStats from "./ExploreStats";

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
          className="object-cover shadow-[0_14px_22px_-12px_rgb(0_0_0/0.8)] transition-transform duration-300 group-hover/cover:-translate-y-1.5"
        />

        {item.mine && (
          <span className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-1.5 whitespace-nowrap bg-darkest/85 px-2 py-1 text-xs font-medium text-contrast">
            {item.mine.status && (
              <span aria-hidden="true" className={`size-2 rounded-full ${statusColor[item.mine.status]}`} />
            )}
            {item.mine.label}
          </span>
        )}
      </Link>

      <div className="min-w-0">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-contrast" title={item.title}>
          <Link href={itemHref(item)} className="hover:underline">
            {item.title}
          </Link>
        </h3>
        <p className="truncate text-xs text-contrast/65">
          {[item.creator, item.kind === "series" ? seriesLabel(item.totalVolumes) : typeLabel[item.type]]
            .filter(Boolean)
            .join(" · ")}
        </p>

        {stat ? <p className="mt-1 text-xs text-contrast/80">{stat}</p> : <ExploreStats item={item} />}
      </div>
    </article>
  );
}
