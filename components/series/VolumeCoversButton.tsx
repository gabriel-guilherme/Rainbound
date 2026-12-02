"use client";

import { ImageIcon, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { setVolumeCovers } from "@/app/(main)/library/series/actions";
import type { ContentType } from "@/generated/prisma/enums";

import VolumeCoverGrid from "./VolumeCoverGrid";
import { useVolumeCovers } from "./useVolumeCovers";

type CoverTarget = { bookId: number; volumeNumber: number; coverUrl: string | null };

type VolumeCoversButtonProps = {
  seriesId: number;
  seriesName: string;
  type: ContentType;
  /* Volumes com número e sem capa enviada (`coverTargets` de getSeriesForOwner). */
  targets: CoverTarget[];
};

/* "Buscar capas" da página da série: acha a capa de cada volume e troca as escolhidas. */
export default function VolumeCoversButton({ targets, ...props }: VolumeCoversButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (targets.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
      >
        <ImageIcon size={16} aria-hidden="true" />
        Buscar capas
      </button>
      {isOpen && <VolumeCoversDialog {...props} targets={targets} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function VolumeCoversDialog({
  seriesId,
  seriesName,
  type,
  targets,
  onClose,
}: VolumeCoversButtonProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const volumes = useMemo(
    () => targets.map((target) => target.volumeNumber).sort((a, b) => a - b),
    [targets],
  );
  const { covers, checked, status, search } = useVolumeCovers(seriesName, type, volumes);
  const [rejected, setRejected] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    dialogRef.current?.showModal();
    void search();
  }, [search]);

  const byVolume = new Map(targets.map((target) => [target.volumeNumber, target]));

  /* Achadas, não desmarcadas e diferentes da capa que o volume já tem. */
  const changes = volumes.flatMap((volume) => {
    const found = covers[String(volume)];
    const target = byVolume.get(volume);

    return found && target && !rejected.has(volume) && found !== target.coverUrl
      ? [{ bookId: target.bookId, coverUrl: found }]
      : [];
  });

  function toggle(volume: number) {
    setRejected((current) => {
      const next = new Set(current);
      if (!next.delete(volume)) next.add(volume);
      return next;
    });
  }

  function save() {
    setError("");

    startTransition(async () => {
      const result = await setVolumeCovers(seriesId, changes);

      if (result.error) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="volume-covers-title"
      onClose={onClose}
      className="m-auto flex max-h-[min(44rem,calc(100dvh-2rem))] w-[min(44rem,calc(100vw-2rem))] flex-col bg-primary p-0 text-contrast shadow-[8px_8px_0_rgb(0_0_0/0.5)] backdrop:bg-darkest/80 [&:not([open])]:hidden"
    >
      <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-5 py-3.5">
        <div className="min-w-0">
          <h2 id="volume-covers-title" className="title-shelf text-3xl">
            Capas dos volumes
          </h2>
          <p className="text-xs text-contrast/60">
            A capa de cada volume de {seriesName}, buscada pelo número. Capas que você enviou não mudam.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Fechar"
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
        >
          <X size={18} />
        </button>
      </div>

      <div className="min-h-40 flex-1 overflow-y-auto px-5 py-4">
        <VolumeCoverGrid
          items={volumes.map((volume) => ({
            volume,
            fallback: byVolume.get(volume)?.coverUrl ?? null,
            found: covers[String(volume)],
            chosen: !rejected.has(volume),
          }))}
          status={status}
          checked={checked}
          onToggle={toggle}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-contrast/10 px-5 py-3.5">
        {error && (
          <p role="alert" className="w-full text-sm text-danger">
            {error}
          </p>
        )}
        <span className="mr-auto text-xs text-contrast/60">
          {changes.length > 0 && `${changes.length} ${changes.length === 1 ? "capa vai mudar" : "capas vão mudar"}`}
        </span>
        {status === "error" && (
          <button
            type="button"
            onClick={() => void search()}
            className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
          >
            Tentar de novo
          </button>
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={save}
          disabled={isPending || status === "searching" || changes.length === 0}
          className="btn-shelf cursor-pointer bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : "Usar estas capas"}
        </button>
      </div>
    </dialog>
  );
}
