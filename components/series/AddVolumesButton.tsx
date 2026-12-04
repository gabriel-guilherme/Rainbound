"use client";

import { useState } from "react";

import AddFromShelfDialog from "./AddFromShelfDialog";

type AddVolumesButtonProps = {
  seriesId: number;
  seriesName: string;
  taken: number[];
  addHref: string;
};

/*
 * "Adicionar volumes" no cabeçalho da série: abre a janela com os livros
 * que a pessoa já tem; de lá, um botão leva ao cadastro de volumes novos.
 */
export default function AddVolumesButton(props: AddVolumesButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf btn-outline"
      >
        Adicionar volumes
      </button>
      {isOpen && <AddFromShelfDialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}
