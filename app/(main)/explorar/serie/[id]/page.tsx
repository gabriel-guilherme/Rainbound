import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import SeriesVolumes from "@/components/explore/SeriesVolumes";
import WorkAlsoRead from "@/components/explore/WorkAlsoRead";
import WorkFollowedPanel from "@/components/explore/WorkFollowedPanel";
import WorkRatingsPanel from "@/components/explore/WorkRatingsPanel";
import { requireApprovedUser } from "@/lib/auth/session";
import { DEFAULT_COVER, typeLabel } from "@/lib/books/labels";
import { formatAverage } from "@/lib/works/rules";
import { getExploreSeries } from "@/lib/works/seriesPage";

export const metadata: Metadata = { title: "Série — Explorar" };

/*
 * Página de uma série no Explorar (/explorar/serie/[id]): os números de
 * todo mundo (anônimos; uma pessoa conta uma vez, com a média dos volumes
 * que avaliou), os volumes, as notas, quem você segue e "Quem leu também
 * leu". Quem tem a série vai para a dela na estante.
 */
export default async function ExploreSeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireApprovedUser();
  const { id } = await params;
  const series = await getExploreSeries(viewer.id, Number(id));

  if (!series) notFound();

  const cover = series.coverUrl ?? series.volumes.find((volume) => volume.coverUrl)?.coverUrl ?? null;
  const tiles = [
    { label: "nota média", value: series.average !== null ? `★ ${formatAverage(series.average)}` : "—", accent: true },
    { label: series.readers === 1 ? "leitor" : "leitores", value: String(series.readers) },
    { label: "lendo agora", value: String(series.readingNow) },
    { label: "querem ler", value: String(series.wanting) },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 pt-32 sm:px-6 lg:px-10">
      <Link
        href="/explorar"
        className="inline-flex items-center gap-2 self-start py-1 pr-2 text-sm uppercase tracking-widest text-contrast/60 transition-colors hover:text-danger"
      >
        <ArrowLeft size={22} aria-hidden="true" />
        Explorar
      </Link>

      <section className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-12">
        <div className="relative aspect-[7/10] w-48 shrink-0 self-center sm:w-64 sm:self-auto">
          <Image
            src={cover || DEFAULT_COVER}
            alt={`Capa de ${series.name}`}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="256px"
            className="object-cover shadow-[0_24px_36px_-16px_rgb(0_0_0/0.9)]"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="text-xs uppercase tracking-[0.3em] text-contrast/70">
            Série · {typeLabel[series.type]}
            {series.totalVolumes ? ` · ${series.totalVolumes} volumes` : ""}
          </span>
          <h1 className="title-shelf text-5xl text-contrast sm:text-7xl">{series.name}</h1>
          {series.creator && <p className="text-base text-contrast/80">{series.creator}</p>}

          <dl className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4">
            {tiles.map((tile) => (
              <div
                key={tile.label}
                className="flex flex-col-reverse gap-1 bg-primary px-4 py-4 shadow-[8px_8px_0_rgb(0_0_0/0.3)] sm:px-5"
              >
                <dt className="text-sm text-contrast/75">{tile.label}</dt>
                <dd className={`title-shelf text-4xl sm:text-5xl ${tile.accent ? "text-danger" : "text-contrast"}`}>
                  {tile.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-3">
            {series.mine ? (
              <Link
                href={`/library/series/${series.mine.id}`}
                className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10"
              >
                Ver na sua estante
              </Link>
            ) : (
              <Link href="/library/new?modo=serie" className="btn-shelf bg-danger text-primary hover:bg-contrast">
                + Colocar a série na estante
              </Link>
            )}
          </div>
        </div>
      </section>

      <SeriesVolumes volumes={series.volumes} />

      <div className="grid gap-6 lg:grid-cols-2">
        <WorkRatingsPanel work={series} />
        <WorkFollowedPanel work={series} emptyText="Ninguém que você segue tem esta série na estante." />
      </div>

      <WorkAlsoRead items={series.alsoRead} />
    </div>
  );
}
