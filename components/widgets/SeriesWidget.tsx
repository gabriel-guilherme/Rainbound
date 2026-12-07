import Link from "next/link";

import { ReadingStatus } from "@/generated/prisma/enums";
import { visibleBooks } from "@/lib/books/privacy";
import { toSpineBook, type SpineBook } from "@/lib/books/spine";
import { formatVolumeNumber } from "@/lib/series/rules";
import { prisma } from "@/lib/services/prisma";
import { activitySeriesHref } from "@/lib/reading/activityFormat";

import CoverThumb from "./parts/CoverThumb";
import SpineGroups from "./parts/SpineGroups";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/* Séries carregadas (o resto aparece rolando). */
const MAX_SERIES = 24;
/* Lombadas por série na versão lombada (as primeiras em ordem). */
const SPINES_PER_SERIES = 16;

type SeriesItem = {
  id: number;
  name: string;
  href: string | null;
  read: number;
  /* Total conhecido ou, sem ele, os volumes na estante. */
  total: number;
  totalKnown: boolean;
  next: SpineBook | null;
  volumes: SpineBook[];
};

/*
 * "Séries em andamento": séries com algum volume por ler (ou com volumes
 * que ainda faltam na estante), da mexida mais recente para a mais antiga.
 * Duas versões (`look`):
 * - cover: capa do próximo volume, nome, "5 de 12 lidos" e a barra;
 * - spine: as lombadas de cada série num pedaço de prateleira.
 * Para quem visita, só volumes não privados; o link vai à série no Explorar.
 */
export default async function SeriesWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const rows = await prisma.series.findMany({
    where: { userId: owner.id },
    select: {
      id: true,
      name: true,
      spineColor: true,
      totalVolumes: true,
      workSeriesId: true,
      books: {
        where: visibleBooks(isOwner),
        orderBy: [{ volumeNumber: "asc" }, { createdAt: "asc" }],
        include: { progress: true },
      },
    },
  });

  const series = rows
    .flatMap((row) => {
      if (row.books.length === 0) return [];

      const volumes = row.books.map((book) => toSpineBook({ ...book, series: row }));
      const read = volumes.filter((book) => book.status === ReadingStatus.READ).length;
      const total = Math.max(row.totalVolumes ?? 0, volumes.length);
      const finished = row.totalVolumes !== null && read >= row.totalVolumes;

      if (finished || read === total) return [];

      const item: SeriesItem = {
        id: row.id,
        name: row.name,
        href: activitySeriesHref(row, isOwner),
        read,
        total,
        totalKnown: row.totalVolumes !== null,
        next:
          volumes.find((book) => book.status === ReadingStatus.READING) ??
          volumes.find((book) => book.status === ReadingStatus.WANT_TO_READ) ??
          null,
        volumes,
      };
      const touchedAt = Math.max(...row.books.map((book) => book.updatedAt.getTime()));

      return [{ item, touchedAt }];
    })
    .sort((a, b) => b.touchedAt - a.touchedAt)
    .slice(0, MAX_SERIES)
    .map(({ item }) => item);

  return (
    <WidgetCard
      title="Séries em andamento"
      action={isOwner ? { href: "/library/series", label: "Ver todas" } : undefined}
    >
      {series.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhuma série em andamento.</p>
      ) : look === "spine" ? (
        <SpineGroups
          isOwner={isOwner}
          layout={variant === "wide" ? "row" : "stack"}
          groups={series.map((item) => ({
            key: String(item.id),
            label: item.name,
            detail: progressLabel(item),
            href: item.href,
            books: item.volumes.slice(0, SPINES_PER_SERIES),
          }))}
        />
      ) : (
        <ul
          className={
            variant === "wide"
              ? `${HORIZONTAL_SCROLL} gap-3`
              : `${VERTICAL_SCROLL} flex flex-col gap-2`
          }
        >
          {series.map((item) => (
            <li key={item.id} className={variant === "wide" ? "w-64 shrink-0" : ""}>
              <SeriesCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}

function progressLabel(item: SeriesItem) {
  return `${item.read} de ${item.total}${item.totalKnown ? "" : "+"} lidos`;
}

function SeriesCard({ item }: { item: SeriesItem }) {
  const percent = item.total ? Math.round((item.read / item.total) * 100) : 0;
  const cover = item.next ?? item.volumes[0];
  const content = (
    <>
      <CoverThumb coverUrl={cover?.coverUrl ?? null} width={44} />

      <span className="min-w-0">
        <span className="block truncate font-medium text-contrast group-hover:text-danger">{item.name}</span>
        <span className="block text-xs tabular-nums text-contrast/55">
          {progressLabel(item)}
          {item.next?.volumeNumber != null && ` · próximo: vol. ${formatVolumeNumber(item.next.volumeNumber)}`}
        </span>
        <span aria-hidden="true" className="mt-2 block h-0.5 bg-contrast/15">
          <span className="block h-full bg-status-read bar-grow" style={{ width: `${percent}%` }} />
        </span>
      </span>
    </>
  );
  const className = "group grid grid-cols-[44px_minmax(0,1fr)] items-center gap-3 bg-darkest/40 p-2 transition-colors";

  return item.href ? (
    <Link href={item.href} className={`${className} hover:bg-secondary`}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
}
