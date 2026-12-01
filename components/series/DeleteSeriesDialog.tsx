"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { deleteSeries } from "@/app/(main)/library/series/actions";
import { SubmitButton } from "@/components/common/SubmitButton";

type DeleteSeriesDialogProps = {
  seriesId: number;
  name: string;
  volumeCount: number;
  fileCount: number;
};

/*
 * "Apagar série": escolhe entre só desfazer o agrupamento (os volumes
 * ficam na estante) ou apagar também todos os volumes.
 */
export default function DeleteSeriesDialog({ seriesId, name, volumeCount, fileCount }: DeleteSeriesDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf text-danger ring-1 ring-inset ring-danger/45 hover:bg-danger/10"
      >
        Apagar série
      </button>

      {isOpen && (
        <Dialog
          seriesId={seriesId}
          name={name}
          volumeCount={volumeCount}
          fileCount={fileCount}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function Dialog({
  seriesId,
  name,
  volumeCount,
  fileCount,
  onClose,
}: DeleteSeriesDialogProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [withVolumes, setWithVolumes] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const volumes = `${volumeCount} ${volumeCount === 1 ? "volume" : "volumes"}`;
  const optionClass =
    "flex cursor-pointer items-start gap-3 border border-contrast/15 p-4 transition-colors hover:border-contrast/35 has-checked:border-interaction has-checked:bg-darkest/40";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-series-title"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_rgb(0_0_0/0.5)] backdrop:bg-darkest/80"
    >
      <form action={deleteSeries}>
        <input type="hidden" name="id" value={seriesId} />

        <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-5 py-3.5">
          <h2 id="delete-series-title" className="title-shelf text-3xl">
            Apagar {name}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar"
            className="flex size-10 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
          >
            <X size={18} />
          </button>
        </div>

        <fieldset className="flex flex-col gap-3 p-5">
          <legend className="sr-only">O que fazer com os volumes</legend>

          <label className={optionClass}>
            <input
              type="radio"
              checked={!withVolumes}
              onChange={() => setWithVolumes(false)}
              className="mt-1 size-4 cursor-pointer accent-interaction"
            />
            <span>
              <span className="block font-medium">Manter os {volumes}</span>
              <span className="block text-sm text-contrast/70">
                Só a série some. Os livros continuam na estante, sem o número do volume.
              </span>
            </span>
          </label>

          <label className={optionClass}>
            <input
              type="radio"
              name="withVolumes"
              value="on"
              checked={withVolumes}
              onChange={() => setWithVolumes(true)}
              className="mt-1 size-4 cursor-pointer accent-danger"
            />
            <span>
              <span className="block font-medium">Apagar também os {volumes}</span>
              <span className="block text-sm text-contrast/70">
                Some tudo: progresso, notas, marcadores
                {fileCount > 0 && ` e ${fileCount} ${fileCount === 1 ? "arquivo enviado" : "arquivos enviados"}`}.
                Não dá para desfazer.
              </span>
            </span>
          </label>
        </fieldset>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-contrast/10 px-5 py-3.5">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
          >
            Cancelar
          </button>
          <SubmitButton pendingLabel="Apagando..." className="">
            {withVolumes ? `Apagar série e ${volumes}` : "Apagar só a série"}
          </SubmitButton>
        </div>
      </form>
    </dialog>
  );
}
