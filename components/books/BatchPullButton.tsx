"use client";

import { useState } from "react";

import AddFromShelfDialog from "@/components/series/AddFromShelfDialog";

type BatchPullButtonProps = {
  bookId: number;
  seriesId: number;
  seriesName: string;
  volume: number;
  from: number;
  to: number;
};

/*
 * "Da estante" na barra do lote: em vez de completar o volume criado,
 * usa um livro que a pessoa já tem no lugar dele.
 */
export default function BatchPullButton({ bookId, seriesId, seriesName, volume, from, to }: BatchPullButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        title="Usar um livro que você já tem no lugar deste volume"
        className="btn-shelf btn-outline"
      >
        Da estante
      </button>
      {isOpen && (
        <AddFromShelfDialog
          seriesId={seriesId}
          seriesName={seriesName}
          taken={[]}
          slot={volume}
          replace={{ bookId, from, to }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
