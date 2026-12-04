"use client";

import { useState } from "react";

import { deleteSeries } from "@/app/(main)/library/series/actions";
import Modal, { ModalFooter } from "@/components/common/Modal";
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
  const [withVolumes, setWithVolumes] = useState(false);

  const volumes = `${volumeCount} ${volumeCount === 1 ? "volume" : "volumes"}`;
  const optionClass =
    "flex cursor-pointer items-start gap-3 border border-contrast/15 p-4 transition-colors hover:border-contrast/35 has-checked:border-interaction has-checked:bg-darkest/40";

  return (
    <Modal title={`Apagar ${name}`} onClose={onClose}>
      <form action={deleteSeries}>
        <input type="hidden" name="id" value={seriesId} />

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

        <ModalFooter className="justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-shelf btn-outline"
          >
            Cancelar
          </button>
          <SubmitButton pendingLabel="Apagando..." className="">
            {withVolumes ? `Apagar série e ${volumes}` : "Apagar só a série"}
          </SubmitButton>
        </ModalFooter>
      </form>
    </Modal>
  );
}
