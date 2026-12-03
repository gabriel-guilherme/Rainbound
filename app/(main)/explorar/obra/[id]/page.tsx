import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";

import WantToReadButton from "@/components/explore/WantToReadButton";
import WorkAlsoRead from "@/components/explore/WorkAlsoRead";
import WorkFollowedPanel from "@/components/explore/WorkFollowedPanel";
import WorkRatingsPanel from "@/components/explore/WorkRatingsPanel";
import WorkReadingPanel from "@/components/explore/WorkReadingPanel";
import WorkShelvesPanel from "@/components/explore/WorkShelvesPanel";
import WorkStatusPanel from "@/components/explore/WorkStatusPanel";
import { requireApprovedUser } from "@/lib/auth/session";
import { DEFAULT_COVER, statusLabel, typeLabel } from "@/lib/books/labels";
import { formatVolumeNumber } from "@/lib/series/rules";
import { formatAverage, seriesHref } from "@/lib/works/rules";
import { getExploreWork } from "@/lib/works/workPage";

export const metadata: Metadata = { title: "Obra — Explorar" };

/*
 * Página de uma obra no Explorar (/explorar/obra/[id]), solta ou volume de
 * série (com o link da série): os números de todo mundo (anônimos) e
 * "Quero ler" (só obra solta); embaixo, os painéis (notas, status, como as
 * pessoas leem, quem você segue, prateleiras) e "Quem leu também leu".
 */
export default async function ExploreWorkPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireApprovedUser();
  const { id } = await params;
  const work = await getExploreWork(viewer.id, Number(id));

  if (!work) notFound();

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
      {/* O mesmo "voltar" com destino fixo da estante (ShelfPageHeader). */}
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
          <span className="text-xs uppercase tracking-[0.3em] text-contrast/70">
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
          {work.creator && <p className="text-base text-contrast/80">{work.creator}</p>}

          {/* Os mesmos quadros dos números do perfil (ProfileStats). */}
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

          {/* "Quero ler" só para obra solta: um volume entra na estante pela série. */}
          <div className="flex flex-wrap items-center gap-3">
            {work.series && !mine ? (
              <Link
                href={seriesHref(work.series.id)}
                className="btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10"
              >
                Ver a série
              </Link>
            ) : (
              <WantToReadButton workId={work.id} mine={mine} />
            )}
            {!mine && !work.series && (
              <span className="text-sm text-contrast/70">Coloca na sua estante, já ligada a esta obra.</span>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <WorkRatingsPanel work={work} />
        <WorkStatusPanel work={work} />
        <WorkReadingPanel work={work} />
        <WorkFollowedPanel work={work} />
        <WorkShelvesPanel work={work} />
      </div>

      <WorkAlsoRead items={work.alsoRead} />
    </div>
  );
}
