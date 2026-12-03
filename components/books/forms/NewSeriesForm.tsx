"use client";

import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState } from "react";

import { createSeriesVolumes } from "@/app/(main)/library/series/actions";
import BackButton from "@/components/common/BackButton";
import { SubmitButton } from "@/components/common/SubmitButton";
import SeriesInfoFields, { type SeriesInfo } from "@/components/series/SeriesInfoFields";
import SeriesPreview from "@/components/series/SeriesPreview";
import TitlePatternEditor from "@/components/series/TitlePatternEditor";
import VolumeCoverGrid from "@/components/series/VolumeCoverGrid";
import { useVolumeCovers } from "@/components/series/useVolumeCovers";
import { useSeriesDraft } from "@/components/series/useSeriesDraft";
import SegmentedControl from "@/components/settings/SegmentedControl";
import ShelfPickerField from "@/components/shelves/ShelfPickerField";
import { ContentType } from "@/generated/prisma/enums";
import { getSpineLook } from "@/lib/books/spine";
import { seriesNameFromTitle, type CatalogResult } from "@/lib/search/rules";
import { DEFAULT_TITLE_PATTERN, MAX_VOLUMES_PER_BATCH, volumeTitle } from "@/lib/series/rules";
import type { SeriesForBatch } from "@/lib/series/server";
import type { SeriesPrefill } from "@/lib/works/prefill";

import AddModeTabs from "./AddModeTabs";
import BigNumberInput from "./BigNumberInput";
import CatalogSearch from "./CatalogSearch";
import FormSection from "./FormSection";

/*
 * Cadastro de uma série em lote (`/library/new?modo=serie`): os dados da
 * série, o intervalo de volumes, onde está a leitura e o que vale para
 * todos. Com `series`, adiciona volumes a uma série que já existe. Com
 * `prefill` ("Colocar a série na estante" no Explorar), os dados vêm da
 * série compartilhada e a nova nasce ligada a ela (`workSeriesId`).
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
  const [coverUrl, setCoverUrl] = useState(series?.sharedCoverUrl ?? prefill?.coverUrl ?? "");
  /* Série escolhida na busca (liga a série à do Explorar). */
  const [sourceKey, setSourceKey] = useState(prefill?.sourceKey ?? "");
  const [useCover, setUseCover] = useState(true);
  const [coverMode, setCoverMode] = useState<"shared" | "each">("shared");
  const [rejectedCovers, setRejectedCovers] = useState<Set<number>>(new Set());
  const [submitError, setSubmitError] = useState("");

  const { volumes, tooMany } = draft;
  const displayName = info.name.trim() || "Série";
  const volumeCovers = useVolumeCovers(info.name, info.type, tooMany ? [] : volumes);
  const sharedCover = useCover ? coverUrl : "";


  const chosenCovers =
    coverMode === "each"
      ? Object.fromEntries(
          Object.entries(volumeCovers.covers).filter(([volume]) => !rejectedCovers.has(Number(volume))),
        )
      : {};

  function searchCovers() {
    setRejectedCovers(new Set());
    void volumeCovers.search();
  }

  function toggleCover(volume: number) {
    setRejectedCovers((current) => {
      const next = new Set(current);
      if (!next.delete(volume)) next.add(volume);
      return next;
    });
  }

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

    try {
      const result = await createSeriesVolumes(formData);

      if (result?.error) setSubmitError(result.error);
    } catch (error) {
      unstable_rethrow(error);
      setSubmitError("Não foi possível adicionar os volumes. Tente de novo.");
    }
  }

  /* Mesma semente da estante (getSpineLookForBook) quando a série já existe. */
  const look = getSpineLook(series ? `series-${series.id}` : `series-draft-${displayName}`, info.type, null);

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
        {prefill && <input type="hidden" name="workSeriesId" value={prefill.workSeriesId} />}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-16">
          <div className="flex min-w-0 flex-col gap-10 text-sm font-medium text-contrast">
            {!series && (
              <FormSection title="A série">
                <SeriesInfoFields value={info} onChange={updateInfo} />
              </FormSection>
            )}

            <FormSection title="Quais volumes você tem">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl">
                <span>Tenho do volume</span>
                <BigNumberInput
                  aria-label="Primeiro volume"
                  name="first"
                  min={0}
                  value={draft.first}
                  onChange={(event) => draft.setFirst(event.target.value)}
                />
                <span>ao</span>
                <BigNumberInput
                  aria-label="Último volume"
                  name="last"
                  min={0}
                  value={draft.last}
                  onChange={(event) => draft.setLast(event.target.value)}
                />
                <span className={`text-sm ${tooMany || volumes.length === 0 ? "text-danger" : "text-contrast/60"}`}>
                  {volumes.length === 0
                    ? "Confira o intervalo"
                    : tooMany
                      ? `Até ${MAX_VOLUMES_PER_BATCH} de uma vez`
                      : `${volumes.length} ${volumes.length === 1 ? "volume" : "volumes"}`}
                </span>
              </div>

              <TitlePatternEditor
                value={titlePattern}
                onChange={setTitlePattern}
                preview={volumeTitle(titlePattern, displayName, volumes[0] ?? 1)}
              />
            </FormSection>

            <FormSection title="Onde você está na leitura">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-xl">
                <label htmlFor="series-read-until">Li até o volume</label>
                <BigNumberInput
                  id="series-read-until"
                  min={0}
                  placeholder="0"
                  value={draft.readUntil}
                  onChange={(event) => draft.setReadUntil(event.target.value)}
                />
              </div>

              {draft.nextToRead !== null && (
                <div className="flex flex-wrap items-center gap-3">
                  <span>E o volume {draft.nextToRead}?</span>
                  <SegmentedControl
                    label={`Volume ${draft.nextToRead}`}
                    options={[
                      { value: "waiting", label: "Ainda não comecei" },
                      { value: "reading", label: "Estou lendo" },
                    ]}
                    value={draft.readingNext ? "reading" : "waiting"}
                    onChange={(choice) => draft.setReadingNext(choice === "reading")}
                  />
                </div>
              )}
            </FormSection>

            <FormSection title="Capas">
              <SegmentedControl
                label="Capas dos volumes"
                options={[
                  { value: "shared", label: "Mesma capa para todos" },
                  { value: "each", label: "Capa de cada volume" },
                ]}
                value={coverMode}
                onChange={(choice) => setCoverMode(choice === "each" ? "each" : "shared")}
              />

              {coverUrl && (
                <label className="flex cursor-pointer items-center gap-3 font-normal">
                  <input
                    type="checkbox"
                    checked={useCover}
                    onChange={(event) => setUseCover(event.target.checked)}
                    className="size-4 cursor-pointer accent-interaction"
                  />
                  <span className="relative h-14 w-10 shrink-0">
                    <Image src={coverUrl} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  {coverMode === "each"
                    ? "Capa da série, para os volumes sem capa achada"
                    : series
                      ? "Usar a mesma capa dos outros volumes"
                      : "Usar esta capa em todos os volumes"}
                </label>
              )}
              <input type="hidden" name="coverUrl" value={sharedCover} />
              <input type="hidden" name="volumeCovers" value={JSON.stringify(chosenCovers)} />

              {coverMode === "each" && (
                <div className="flex flex-col gap-4 font-normal">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={searchCovers}
                      disabled={!info.name.trim() || volumes.length === 0 || tooMany || volumeCovers.status === "searching"}
                      className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {volumeCovers.status === "idle" ? "Buscar capas" : "Buscar de novo"}
                    </button>
                    <p className="text-xs text-contrast/60">
                      {info.type === ContentType.COMIC ? "No Metron e no Open Library" : "No Open Library"}, pelo
                      nome da série e o número de cada volume.
                    </p>
                  </div>

                  {volumeCovers.status !== "idle" && (
                    <VolumeCoverGrid
                      items={volumes.map((volume) => ({
                        volume,
                        fallback: sharedCover || null,
                        found: volumeCovers.covers[String(volume)],
                        chosen: !rejectedCovers.has(volume),
                      }))}
                      status={volumeCovers.status}
                      checked={volumeCovers.checked}
                      onToggle={toggleCover}
                    />
                  )}
                </div>
              )}
            </FormSection>

            <FormSection title="Para todos os volumes">
              <ShelfPickerField />


              <label className="flex cursor-pointer items-start gap-3 text-sm text-contrast">
                <input type="checkbox" name="isPrivate" className="mt-0.5 size-4 cursor-pointer accent-interaction" />
                <span>
                  <span className="block font-medium">Livros privados</span>
                  <span className="block text-xs font-normal text-contrast/60">
                    Só você vê: ficam fora do seu perfil e da sua atividade para os outros.
                  </span>
                </span>
              </label>
            </FormSection>
          </div>

          <SeriesPreview
            name={displayName}
            creator={info.creator}
            titlePattern={titlePattern}
            volumes={volumes}
            bands={draft.bands}
            counts={draft.counts}
            look={look}
          />
        </div>

        <div className="sticky bottom-0 z-10 -mx-4 mt-12 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 bg-primary px-4 py-4 shadow-[0_-6px_0_rgb(0_0_0/0.25)] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          {submitError ? (
            <p role="alert" className="mr-auto text-sm text-danger">
              {submitError}
            </p>
          ) : (
            <p className="mr-auto hidden text-xs text-contrast/60 sm:block">
              Depois de adicionar, você completa cada volume (capa, páginas, arquivo) um por um, ou pula.
            </p>
          )}

          <Link
            href={series ? `/library/series/${series.id}` : "/library"}
            className="text-sm text-contrast/70 transition-colors hover:text-contrast"
          >
            Cancelar
          </Link>

          <SubmitButton pendingLabel="Adicionando..." className="h-12 px-7">
            {volumes.length > 0 && !tooMany
              ? `Adicionar ${volumes.length} ${volumes.length === 1 ? "volume" : "volumes"}`
              : "Adicionar volumes"}
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
