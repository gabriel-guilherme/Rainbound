"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import AddFromShelfDialog from "./AddFromShelfDialog";

type MissingVolumeSlotProps = {
  volume: number;
  seriesId: number;
  seriesName: string;
  taken: number[];
  addHref: string;
};

/*
 * Espaço vazio na página da série: abre a escolha de um livro da estante
 * para esse número (com o atalho para cadastrar um volume novo).
 */
export default function MissingVolumeSlot({ volume, ...props }: MissingVolumeSlotProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={`Preencher o volume ${volume}`}
        className="flex w-full cursor-pointer flex-col gap-1.5 text-left text-contrast/50 transition-colors hover:text-contrast"
      >
        <span className="flex aspect-[7/10] w-full flex-col items-center justify-center gap-1 border-2 border-dashed border-contrast/20">
          <span className="font-display text-3xl font-extrabold">{volume}</span>
          <Plus size={18} aria-hidden="true" />
        </span>
        <span className="text-xs">Não cadastrado</span>
      </button>
      {isOpen && <AddFromShelfDialog {...props} slot={volume} onClose={() => setIsOpen(false)} />}
    </>
  );
}
