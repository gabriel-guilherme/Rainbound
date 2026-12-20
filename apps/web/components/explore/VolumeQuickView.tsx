"use client";

import Link from "next/link";

import CoverZoom from "@/components/books/CoverZoom";
import QuickViewDialog from "@/components/books/QuickViewDialog";
import StarRating from "@/components/books/StarRating";
import type { ContentType } from "@rainbound/db/enums";
import { DEFAULT_COVER, typeLabel } from "@rainbound/core/books/labels";
import { formatVolumeNumber } from "@rainbound/core/series/rules";
import { formatAverage, plural, workHref } from "@rainbound/core/works/rules";
import type { ExploreSeriesVolume } from "@rainbound/core/works/server/seriesPage";

import AddToMySeriesForm from "./AddToMySeriesForm";
import WantToReadButton from "./WantToReadButton";

/*
 * Janela rápida de um volume do Explorar que a pessoa ainda não tem (o
 * que ela tem abre a janela do livro dela, BookQuickView). Mesmo visual:
 * capa, título, leitores e nota; nas ações, "Quero ler" (na série ligada,
 * criada se ela não tem), "Adicionar a uma série sua" e a página do volume.
 */
export default function VolumeQuickView({
  volume,
  series,
  myTypeSeries,
  guest,
  onClose,
}: {
  volume: ExploreSeriesVolume;
  series: { name: string; type: ContentType };
  myTypeSeries: { id: number; name: string; linked: boolean }[];
  /* Visitante: "Quero ler" leva ao login. */
  guest: boolean;
  onClose: () => void;
}) {
  return (
    <QuickViewDialog label={volume.title} onClose={onClose}>
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-4 pb-5 pt-5 sm:px-5">
        <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 sm:grid-cols-[128px_minmax(0,1fr)] sm:gap-5">
          <CoverZoom src={volume.coverUrl ?? DEFAULT_COVER} title={volume.title} />

          <div className="flex min-w-0 flex-col gap-3 pr-8">
            <div>
              <h2 className="title-shelf text-3xl break-words sm:text-4xl">{volume.title}</h2>
              <p className="mt-1 text-sm text-contrast/70">
                {volume.volumeNumber !== null ? `Vol. ${formatVolumeNumber(volume.volumeNumber)} de ` : "Da série "}
                {series.name}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-darkest/50 px-2 py-1 text-contrast/70">{typeLabel[series.type]}</span>
              <span className="bg-darkest/50 px-2 py-1 text-contrast/70">
                {plural(volume.readers, "leitor", "leitores")}
              </span>
              {volume.average !== null && (
                <StarRating value={volume.average} label={`Nota média ${formatAverage(volume.average)} de 5`} />
              )}
            </div>
          </div>
        </div>

        {myTypeSeries.length > 0 && (
          <AddToMySeriesForm
            workId={volume.id}
            volumeNumber={volume.volumeNumber}
            type={series.type}
            linkedSeriesId={myTypeSeries.find((item) => item.linked)?.id ?? null}
          />
        )}
      </div>

      {/* As mesmas ações no rodapé da janela do livro. */}
      <div className="flex flex-wrap items-start gap-2 border-t border-contrast/10 px-4 py-3 sm:px-5">
        <WantToReadButton workId={volume.id} mine={null} guest={guest} className="max-sm:flex-1" />
        <Link
          href={workHref(volume.id)}
          className="btn-shelf btn-outline max-sm:flex-1"
        >
          Ver página do volume
        </Link>
      </div>
    </QuickViewDialog>
  );
}
