import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import BackButton from "@/components/common/BackButton";
import StatTiles from "@/components/common/StatTiles";
import WantToReadButton from "@/components/explore/WantToReadButton";
import WorkAlsoRead from "@/components/explore/WorkAlsoRead";
import WorkFollowedPanel from "@/components/explore/WorkFollowedPanel";
import WorkRatingsPanel from "@/components/explore/WorkRatingsPanel";
import WorkReadingPanel from "@/components/explore/WorkReadingPanel";
import WorkShelvesPanel from "@/components/explore/WorkShelvesPanel";
import WorkStatusPanel from "@/components/explore/WorkStatusPanel";
import { getViewerId } from "@/lib/auth/session";
import { DEFAULT_COVER, statusLabel, typeLabel } from "@rainbound/core/books/labels";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import { formatAverage, seriesHref, workHref } from "@rainbound/core/works/rules";
import type { getExploreWorkView } from "@rainbound/core/pages/server/explore";

import { apiPageData } from "@/lib/api/server";
import { formatCreators } from "@rainbound/core/books/creators";
import { reportHref } from "@rainbound/core/reports/rules";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;

  return { title: "Obra — Explorar", alternates: { canonical: workHref(Number(id)) } };
}

/*
 * Página de uma obra no Explorar (/explorar/obra/[id]), solta ou volume de
 * série (com o link da série): os números de todo mundo (anônimos) e
 * "Quero ler" (só obra solta); embaixo, os painéis (notas, status, como as
 * pessoas leem, quem você segue, prateleiras) e "Quem leu também leu".
 * Aberta a visitantes: sem o exemplar e quem você segue; "Quero ler" leva
 * ao login.
 */
export default async function ExploreWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const viewerId = await getViewerId();
  const { id } = await params;
  const work = await apiPageData<Awaited<ReturnType<typeof getExploreWorkView>>>(
    `/v1/explore/works/${Number(id) || 0}`,
  );

  const mine = work.mine
    ? { href: `/library/${work.mine.id}`, label: statusLabel[work.mine.status], status: work.mine.status }
    : null;
  const finished = work.statuses.find((item) => item.status === "READ")?.count ?? 0;
  const wanting = work.statuses.find((item) => item.status === "WANT_TO_READ")?.count ?? 0;

  const tiles = [
    { label: "nota média", value: work.average !== null ? `★ ${formatAverage(work.average)}` : "—", accent: true },
    { label: work.readers === 1 ? "leitor" : "leitores", value: String(work.readers) },
    { label: "terminaram", value: String(finished) },
    { label: "querem ler", value: String(wanting) },
  ];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 pt-32 sm:px-6 lg:px-10">
      <BackButton fallbackHref="/explorar" className="" />

      <section className="flex flex-col gap-8 sm:flex-row sm:items-start sm:gap-12">
        <div className="relative aspect-[7/10] w-48 shrink-0 self-center sm:w-64 sm:self-auto">
          <Image
            src={work.coverUrl || DEFAULT_COVER}
            alt={`Capa de ${work.title}`}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="256px"
            className="object-cover shadow-[0_24px_36px_-16px_rgb(0_0_0/0.9)]"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="text-xs eyebrow text-contrast/70">
            {typeLabel[work.type]}
            {work.series && (
              <>
                {" · "}
                {work.series.volumeNumber !== null ? `Volume ${formatVolumeNumber(work.series.volumeNumber)} de ` : "Da série "}
                <Link href={seriesHref(work.series.id)} className="text-interaction normal-case tracking-normal hover:underline">
                  {work.series.name}
                </Link>
              </>
            )}
          </span>
          <h1 className="title-shelf text-5xl text-contrast sm:text-7xl">{work.title}</h1>
          {work.creator && <p className="text-base text-contrast/80">{formatCreators(work.creator)}</p>}

          {/* Os mesmos quadros dos números do perfil. */}
          <div className="mt-2">
            <StatTiles tiles={tiles} size="medium" />
          </div>

          {/*
            * "Quero ler" põe direto na estante (um volume, na série da pessoa,
            * criada se ela não tem); "Ajustar antes" abre o cadastro já
            * preenchido e ligado à obra.
            */}
          <div className="flex flex-wrap items-start gap-3">
            <WantToReadButton workId={work.id} mine={mine} guest={!viewerId} />
            {work.series && (
              <Link
                href={seriesHref(work.series.id)}
                className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10"
              >
                Ver a série
              </Link>
            )}
            {viewerId && !mine && (
              <Link
                href={`/library/new?modo=obra&explorar=${work.id}`}
                className="inline-flex min-h-11 items-center text-sm text-interaction underline-offset-4 hover:underline"
              >
                Ajustar antes
              </Link>
            )}
          </div>
          {viewerId && !mine && work.series && (
            <p className="text-sm text-contrast/70">
              “Quero ler” põe este volume na sua série de {work.series.name}, criada se você ainda não tem.
            </p>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <WorkRatingsPanel work={work} />
        <WorkStatusPanel work={work} />
        <WorkReadingPanel work={work} />
        {viewerId && <WorkFollowedPanel work={work} />}
        <WorkShelvesPanel work={work} />
      </div>

      <WorkAlsoRead items={work.alsoRead} />

      <p className="text-xs text-contrast/45">
        Capa ou informação errada, ou que viola direitos?{" "}
        <Link href={reportHref(`/explorar/obra/${work.id}`)} className="underline-offset-4 hover:text-danger hover:underline">
          Denunciar
        </Link>
      </p>
    </div>
  );
}
