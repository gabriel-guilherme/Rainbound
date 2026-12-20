"use client";

import { unstable_rethrow } from "next/navigation";
import { useState } from "react";

import { createSeriesVolumes } from "@/app/(main)/library/series/actions";
import BackButton from "@/components/common/BackButton";
import { SubmitButton } from "@/components/common/SubmitButton";
import BatchCoverFields from "@/components/series/BatchCoverFields";
import ReadingPointFields from "@/components/series/ReadingPointFields";
import SeriesInfoFields, { type SeriesInfo } from "@/components/series/SeriesInfoFields";
import SeriesPreview from "@/components/series/SeriesPreview";
import TitlePatternEditor from "@/components/series/TitlePatternEditor";
import VolumeNamesField from "@/components/series/VolumeNamesField";
import VolumeSpansFields from "@/components/series/VolumeSpansFields";
import { useSeriesDraft } from "@/components/series/useSeriesDraft";
import ShelfPickerField from "@/components/shelves/ShelfPickerField";
import { ContentType } from "@rainbound/db/enums";
import { getSpineLook } from "@rainbound/core/books/spine";
import { seriesNameFromTitle, type CatalogResult } from "@rainbound/core/search/rules";
import { MAX_VOLUMES_PER_BATCH } from "@rainbound/core/series/rules";
import type { SeriesForBatch } from "@rainbound/core/series/server/series";
import { DEFAULT_TITLE_PATTERN, namesForVolumes, patternUsesWorkName, volumeTitle } from "@rainbound/core/series/titles";
import type { SeriesPrefill } from "@rainbound/core/works/server/prefill";

import AddModeTabs from "./AddModeTabs";
import CatalogSearch from "./CatalogSearch";
import FormActionBar from "./FormActionBar";
import FormSection from "./FormSection";

/*
 * Cadastro de uma série em lote (`/library/new?modo=serie`): os dados da
 * série, os volumes (um ou mais intervalos) e o título de cada um, onde
 * está a leitura, as capas e o que vale para todos. Com `series`, adiciona
 * volumes a uma série que já existe. Com `prefill` ("Colocar a série na
 * estante" no Explorar), os dados vêm da série compartilhada e a nova
 * nasce ligada a ela (`workSeriesId`).
 */
export default function NewSeriesForm({
  series,
  prefill = null,
}: {
  series: SeriesForBatch | null;
  prefill?: SeriesPrefill | null;
}) {
  const [info, setInfo] = useState<SeriesInfo>({
    name: series?.name ?? prefill?.name ?? "",
    creator: series?.creator ?? prefill?.creator ?? "",
    type: series?.type ?? prefill?.type ?? ContentType.MANGA,
    totalVolumes: series?.totalVolumes ? String(series.totalVolumes) : (prefill?.totalVolumes ?? ""),
  });
  const nextVolume = series?.nextVolume ?? 1;
  const knownTotal = series?.totalVolumes ?? (prefill?.totalVolumes ? Number(prefill.totalVolumes) : null);
  const draft = useSeriesDraft({
    first: nextVolume,
    last: knownTotal && knownTotal >= nextVolume ? knownTotal : nextVolume + 9,
  });
  const [titlePattern, setTitlePattern] = useState(DEFAULT_TITLE_PATTERN);
  const [volumeNames, setVolumeNames] = useState<Record<string, string>>({});
  const [coverUrl, setCoverUrl] = useState(series?.sharedCoverUrl ?? prefill?.coverUrl ?? "");
  /* Série escolhida na busca (liga a série à do Explorar). */
  const [sourceKey, setSourceKey] = useState(prefill?.sourceKey ?? "");
  const [submitError, setSubmitError] = useState("");

  const { volumes, tooMany } = draft;
  const emptySeries = draft.empty && !series;
  const batchVolumes = tooMany ? [] : volumes;
  const displayName = info.name.trim() || "Série";
  const chosenNames = namesForVolumes(titlePattern, volumeNames, batchVolumes);

  function updateInfo(patch: Partial<SeriesInfo>) {
    setInfo((current) => ({ ...current, ...patch }));
  }

  /* Resultado da busca: nome, autor, capa e, se a fonte souber, o total de volumes. */
  function handleSelect(result: CatalogResult) {
    updateInfo({
      name: result.seriesName ?? seriesNameFromTitle(result.title),
      creator: result.creator ?? "",
      ...(result.totalVolumes ? { totalVolumes: String(result.totalVolumes) } : {}),
    });
    setCoverUrl(result.coverUrl ?? "");
    setSourceKey(result.sourceKey ?? "");
  }

  async function handleSubmit(formData: FormData) {
    setSubmitError("");

    /* O que está nos campos não fecha (ou passa do limite): não manda um lote diferente do que aparece. */
    if (tooMany) return setSubmitError(`Dá para adicionar até ${MAX_VOLUMES_PER_BATCH} volumes de uma vez.`);
    if (volumes.length === 0 && !emptySeries) {
      return setSubmitError(draft.empty ? "Escolha pelo menos um volume." : "Confira os intervalos de volumes.");
    }

    try {
      const result = await createSeriesVolumes(formData);

      if (result?.error) setSubmitError(result.error);
    } catch (error) {
      unstable_rethrow(error);
      setSubmitError(
        emptySeries ? "Não foi possível criar a série. Tente de novo." : "Não foi possível adicionar os volumes. Tente de novo.",
      );
    }
  }

  /* Mesma semente da estante (getSpineLookForBook) quando a série já existe. */
  const look = getSpineLook(
    series ? `series-${series.id}` : `series-draft-${displayName}`,
    info.type,
    null,
    series?.spineColor ?? null,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pt-32 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <BackButton />
        {!series && <AddModeTabs current="serie" />}
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className="title-shelf min-w-0 text-4xl text-contrast sm:text-6xl">
          {series ? `Adicionar a ${series.name}` : "Nova série"}
        </h1>

        {!series && <CatalogSearch onSelect={handleSelect} type={info.type} mode="series" />}
      </div>

      <form action={handleSubmit}>
        {series && (
          <>
            <input type="hidden" name="seriesId" value={series.id} />
            <input type="hidden" name="name" value={series.name} />
            <input type="hidden" name="creator" value={series.creator ?? ""} />
          </>
        )}
        <input type="hidden" name="bands" value={JSON.stringify(draft.bands)} />
        <input type="hidden" name="sourceKey" value={sourceKey} />
        <input type="hidden" name="volumeNames" value={JSON.stringify(chosenNames)} />
        {prefill && <input type="hidden" name="workSeriesId" value={prefill.workSeriesId} />}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-10 text-sm font-medium text-contrast">
            {!series && (
              <FormSection title="A série" tour="add-series-info">
                <SeriesInfoFields value={info} onChange={updateInfo} />
              </FormSection>
            )}

            <FormSection title="Quais volumes você tem" tour="add-series-volumes">
              <VolumeSpansFields draft={draft} adding={Boolean(series)} />

              {!emptySeries && (
                <TitlePatternEditor
                  value={titlePattern}
                  onChange={setTitlePattern}
                  preview={volumeTitle(titlePattern, displayName, volumes[0] ?? 1, chosenNames[String(volumes[0])])}
                />
              )}

              {patternUsesWorkName(titlePattern) && batchVolumes.length > 0 && (
                <VolumeNamesField
                  volumes={batchVolumes}
                  names={volumeNames}
                  withoutNumber={!titlePattern.includes("{n}")}
                  onChange={(volume, name) => setVolumeNames((current) => ({ ...current, [String(volume)]: name }))}
                />
              )}
            </FormSection>

            {!emptySeries && (
              <>
                <FormSection title="Onde você está na leitura" tour="add-series-progress">
                  <ReadingPointFields draft={draft} />
                </FormSection>

                <FormSection title="Capas">
                  <BatchCoverFields
                    seriesName={info.name}
                    type={info.type}
                    volumes={batchVolumes}
                    names={chosenNames}
                    coverUrl={coverUrl}
                    adding={Boolean(series)}
                  />
                </FormSection>

                <FormSection title="Para todos os volumes">
                  <ShelfPickerField />

                  <label className="flex cursor-pointer items-start gap-3 text-sm text-contrast">
                    <input
                      type="checkbox"
                      name="isPrivate"
                      className="mt-0.5 check"
                    />
                    <span>
                      <span className="block font-medium">Livros privados</span>
                      <span className="block text-xs font-normal text-contrast/60">
                        Só você vê: ficam fora do seu perfil e da sua atividade para os outros.
                      </span>
                    </span>
                  </label>
                </FormSection>
              </>
            )}
          </div>

          <SeriesPreview
            name={displayName}
            creator={info.creator}
            titlePattern={titlePattern}
            volumeNames={chosenNames}
            volumes={volumes}
            bands={draft.bands}
            counts={draft.counts}
            look={look}
          />
        </div>

        <FormActionBar
          error={submitError}
          hint={
            emptySeries
              ? "Depois, na página da série, você adiciona os volumes quando quiser."
              : "Depois de adicionar, você completa cada volume (capa, páginas, arquivo) um por um, ou pula."
          }
          cancelHref={series ? `/library/series/${series.id}` : "/library"}
        >
          <SubmitButton pendingLabel={emptySeries ? "Criando..." : "Adicionando..."} className="h-12 px-7">
            {emptySeries
              ? "Criar série sem volumes"
              : volumes.length > 0 && !tooMany
                ? `Adicionar ${volumes.length} ${volumes.length === 1 ? "volume" : "volumes"}`
                : "Adicionar volumes"}
          </SubmitButton>
        </FormActionBar>
      </form>
    </div>
  );
}
