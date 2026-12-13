"use client";

import Image from "next/image";
import { useState } from "react";

import SegmentedControl from "@/components/settings/SegmentedControl";
import { ContentType } from "@/generated/prisma/enums";

import { useVolumeCovers } from "./useVolumeCovers";
import VolumeCoverGrid from "./VolumeCoverGrid";

type BatchCoverFieldsProps = {
  seriesName: string;
  type: ContentType;
  volumes: number[];
  names: Record<string, string>;
  coverUrl: string;
  adding: boolean;
};

/*
 * Capas do cadastro em lote: a mesma para todos ou a de cada volume,
 * buscada no catálogo (dá para recusar uma a uma). Vai no formulário como
 * `coverUrl` e `volumeCovers` (JSON número → URL).
 */
export default function BatchCoverFields({ seriesName, type, volumes, names, coverUrl, adding }: BatchCoverFieldsProps) {
  const [useCover, setUseCover] = useState(true);
  const [coverMode, setCoverMode] = useState<"shared" | "each">("shared");
  const [rejected, setRejected] = useState<Set<number>>(new Set());
  const volumeCovers = useVolumeCovers(seriesName, type, volumes, names);

  const sharedCover = useCover ? coverUrl : "";
  const chosenCovers =
    coverMode === "each"
      ? Object.fromEntries(Object.entries(volumeCovers.covers).filter(([volume]) => !rejected.has(Number(volume))))
      : {};

  function search() {
    setRejected(new Set());
    void volumeCovers.search();
  }

  function toggle(volume: number) {
    setRejected((current) => {
      const next = new Set(current);
      if (!next.delete(volume)) next.add(volume);
      return next;
    });
  }

  return (
    <>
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
            : adding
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
              onClick={search}
              disabled={!seriesName.trim() || volumes.length === 0 || volumeCovers.status === "searching"}
              className="btn-shelf btn-outline disabled:cursor-not-allowed disabled:opacity-40"
            >
              {volumeCovers.status === "idle" ? "Buscar capas" : "Buscar de novo"}
            </button>
            <p className="text-xs text-contrast/60">
              {type === ContentType.COMIC ? "No Metron e no Open Library" : "No Open Library"}, pelo nome da série e o
              número de cada volume (e pelo nome, nos que têm).
            </p>
          </div>

          {volumeCovers.namesChanged && volumeCovers.status !== "searching" && (
            <p role="status" className="text-xs text-contrast/80">
              Os nomes dos volumes mudaram depois da busca. Busque de novo para procurar as capas por eles.
            </p>
          )}

          {volumeCovers.status !== "idle" && (
            <VolumeCoverGrid
              items={volumes.map((volume) => ({
                volume,
                fallback: sharedCover || null,
                found: volumeCovers.covers[String(volume)],
                chosen: !rejected.has(volume),
              }))}
              status={volumeCovers.status}
              checked={volumeCovers.checked}
              onToggle={toggle}
            />
          )}
        </div>
      )}
    </>
  );
}
