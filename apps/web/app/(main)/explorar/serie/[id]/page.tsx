import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import BackButton from "@/components/common/BackButton";
import StatTiles from "@/components/common/StatTiles";
import AddSeriesButton from "@/components/explore/AddSeriesButton";
import SeriesVolumes from "@/components/explore/SeriesVolumes";
import WorkAlsoRead from "@/components/explore/WorkAlsoRead";
import WorkFollowedPanel from "@/components/explore/WorkFollowedPanel";
import WorkRatingsPanel from "@/components/explore/WorkRatingsPanel";
import { getViewerId } from "@/lib/auth/session";
import { DEFAULT_COVER, typeLabel } from "@rainbound/core/books/labels";
import { formatAverage, seriesHref } from "@rainbound/core/works/rules";
import type { getExploreSeriesView } from "@rainbound/core/pages/server/explore";

import { apiPageData } from "@/lib/api/server";
import { formatCreators } from "@rainbound/core/books/creators";
import { reportHref } from "@rainbound/core/reports/rules";

/* Canonical sem a página dos volumes (?pagina=). */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;

  return { title: "Série — Explorar", alternates: { canonical: seriesHref(Number(id)) } };
}

/*
 * Página de uma série no Explorar (/explorar/serie/[id]): os números de
 * todo mundo (anônimos; uma pessoa conta uma vez, com a média dos volumes
 * que avaliou), os volumes, as notas, quem você segue e "Quem leu também
 * leu". Quem tem a série vai para a dela na estante. Aberta a visitantes:
 * sem a série e quem você segue; "+ Série na estante" leva ao login.
 */
export default async function ExploreSeriesPage({ params }: { params: Promise<{ id: string }> }) {
  const viewerId = await getViewerId();
  const { id } = await params;
  const series = await apiPageData<Awaited<ReturnType<typeof getExploreSeriesView>>>(
    `/v1/explore/series/${Number(id) || 0}`,
  );

  const cover = series.coverUrl ?? series.volumes.find((volume) => volume.coverUrl)?.coverUrl ?? null;
  const tiles = [
    { label: "nota média", value: series.average !== null ? `★ ${formatAverage(series.average)}` : "—", accent: true },
    { label: series.readers === 1 ? "leitor" : "leitores", value: String(series.readers) },
    { label: "lendo agora", value: String(series.readingNow) },
    { label: "querem ler", value: String(series.wanting) },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 pt-32 sm:px-6 lg:px-10">
      <BackButton fallbackHref="/explorar" className="" />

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
          <span className="text-xs eyebrow text-contrast/70">
            Série · {typeLabel[series.type]}
            {series.totalVolumes ? ` · ${series.totalVolumes} volumes` : ""}
          </span>
          <h1 className="title-shelf text-5xl text-contrast sm:text-7xl">{series.name}</h1>
          {series.creator && <p className="text-base text-contrast/80">{formatCreators(series.creator)}</p>}

          {/* Os mesmos quadros dos números do perfil. */}
          <div className="mt-2">
            <StatTiles tiles={tiles} size="medium" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {series.mine ? (
              <Link
                href={`/library/series/${series.mine.id}`}
                className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10"
              >
                Ver na sua estante
              </Link>
            ) : (
              /* Direto: a série na estante, sem volumes; "Ajustar antes" abre o cadastro em lote preenchido. */
              <>
                <AddSeriesButton workSeriesId={series.id} guest={!viewerId} />
                {viewerId && (
                  <Link
                    href={`/library/new?modo=serie&explorar=${series.id}`}
                    className="inline-flex min-h-11 items-center text-sm text-interaction underline-offset-4 hover:underline"
                  >
                    Ajustar antes
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <SeriesVolumes
        seriesId={series.id}
        volumes={series.volumes}
        series={{ name: series.name, type: series.type }}
        myTypeSeries={series.myTypeSeries}
        guest={!viewerId}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <WorkRatingsPanel work={series} series />
        {viewerId && (
          <WorkFollowedPanel work={series} emptyText="Ninguém que você segue tem esta série na estante." />
        )}
      </div>

      <WorkAlsoRead items={series.alsoRead} />

      <p className="text-xs text-contrast/45">
        Capa ou informação errada, ou que viola direitos?{" "}
        <Link href={reportHref(`/explorar/serie/${series.id}`)} className="underline-offset-4 hover:text-danger hover:underline">
          Denunciar
        </Link>
      </p>
    </div>
  );
}
