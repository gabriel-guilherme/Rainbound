import Image from "next/image";
import Link from "next/link";

import { DEFAULT_COVER, typeLabel } from "@rainbound/core/books/labels";
import { EXPLORE_LISTS, formatAverage, itemHref, listStat, seriesLabel } from "@rainbound/core/works/rules";
import type { ShowcaseSlide } from "@rainbound/core/works/server/lists";

import AddSeriesButton from "./AddSeriesButton";
import WantToReadButton from "./WantToReadButton";
import { formatCreators } from "@rainbound/core/books/creators";

/*
 * Um slide do destaque da vitrine (ExploreHero). Todos ficam montados e
 * empilhados; só o ativo aparece (esmaecimento cruzado), e os outros
 * ficam inertes e escondidos dos leitores de tela. Assim as imagens já
 * estão carregadas quando o slide aparece.
 */
export default function ExploreHeroSlide({
  slide: { list, item },
  index,
  count,
  active,
  guest,
}: {
  slide: ShowcaseSlide;
  index: number;
  count: number;
  active: boolean;
  /* Visitante: os botões levam ao login. */
  guest: boolean;
}) {
  const cover = item.coverUrl || DEFAULT_COVER;

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} de ${count}: ${EXPLORE_LISTS[list].title}`}
      aria-hidden={!active}
      inert={!active}
      className={`relative isolate col-start-1 row-start-1 grid h-full grid-cols-[6.5rem_minmax(0,1fr)] content-start gap-x-4 gap-y-5 p-5 pb-16 transition-opacity duration-500 motion-reduce:transition-none sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[1fr_auto] sm:content-stretch sm:gap-x-10 sm:gap-y-4 sm:px-16 sm:pb-16 sm:pt-8 ${
        active ? "z-10 opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <Image src={cover} alt="" fill sizes="100vw" loading="eager" className="scale-110 object-cover opacity-25 blur-2xl" />
      </div>

      <Link
        href={itemHref(item)}
        aria-label={`Abrir ${item.title}`}
        className="relative aspect-[7/10] w-full sm:row-span-2 sm:w-[calc((var(--hero-h)_-_6rem)*0.7)] sm:self-center"
      >
        <Image
          src={cover}
          alt=""
          fill
          loading="eager"
          fetchPriority={index === 0 ? "high" : "auto"}
          sizes="208px"
          className="object-cover shadow-[0_22px_32px_-14px_rgb(0_0_0/0.9)]"
        />
      </Link>

      <div className="flex min-w-0 flex-col gap-2 sm:justify-end sm:gap-3">
        <span className="text-[0.65rem] eyebrow text-status-read sm:text-xs">
          {EXPLORE_LISTS[list].title}
        </span>
        <h2 className="title-shelf line-clamp-3 text-3xl text-contrast sm:line-clamp-2 sm:text-[clamp(2.25rem,calc(var(--hero-h)*0.15),4.5rem)]">
          <Link href={itemHref(item)} className="hover:text-interaction">
            {item.title}
          </Link>
        </h2>
        <p className="truncate text-xs text-contrast/75 sm:text-sm">
          {[formatCreators(item.creator), item.kind === "series" ? seriesLabel(item.totalVolumes) : typeLabel[item.type]]
            .filter(Boolean)
            .join(" · ")}
        </p>

        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-contrast/85 sm:gap-x-5 sm:text-sm">
          <span>{listStat(list, item)}</span>
          {list !== "bem-avaliadas" && item.average !== null && (
            <span>
              <strong className="text-danger">★ {formatAverage(item.average)}</strong>
            </span>
          )}
          {list !== "novas" && list !== "mais-lidas" && (
            <span>
              {item.readers} {item.readers === 1 ? "leitor" : "leitores"}
            </span>
          )}
        </p>
      </div>

      <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 sm:col-start-2 sm:flex sm:flex-wrap sm:self-start">
        {item.kind === "work" ? (
          <WantToReadButton workId={item.id} mine={item.mine} guest={guest} className="w-full sm:w-auto" />
        ) : item.mine ? (
          <Link
            href={item.mine.href}
            className="btn-shelf w-full text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 sm:w-auto"
          >
            {item.mine.label}
          </Link>
        ) : (
          <AddSeriesButton workSeriesId={item.id} guest={guest} className="w-full sm:w-auto" />
        )}
        <Link
          href={itemHref(item)}
          className="btn-shelf w-full text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 sm:w-auto"
        >
          {item.kind === "series" ? "Ver a série" : "Ver a obra"}
        </Link>
      </div>
    </div>
  );
}
