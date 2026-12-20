import { useMemo, useState } from "react";

import { parseVolumeNumber } from "@rainbound/core/series/rules";
import type { SeriesCandidate } from "@rainbound/core/series/server/series";

/*
 * Escolha de livros da estante para uma série (AddFromShelfDialog): cada
 * livro marcado com o número digitado. Com `slot`, um livro só, naquele
 * número; sem ele, vários, cada um com o seu.
 */
export default function useShelfPicks(taken: number[], slot?: number) {
  /* Livro escolhido → número digitado (texto, aceita "10,5"). */
  const [chosen, setChosen] = useState<Map<number, string>>(new Map());
  const takenSet = useMemo(() => new Set(taken), [taken]);

  const usedNumbers = (except?: number) =>
    new Set(
      [...chosen]
        .filter(([bookId]) => bookId !== except)
        .map(([, volume]) => parseVolumeNumber(volume))
        .filter((volume): volume is number => volume !== null),
    );

  /* Sugestão para um livro marcado: o número do título, se livre; senão o primeiro inteiro livre. */
  function suggestVolume(book: SeriesCandidate) {
    const used = usedNumbers(book.id);
    const isFree = (volume: number) => !takenSet.has(volume) && !used.has(volume);

    if (book.guess !== null && isFree(book.guess)) return String(book.guess);

    for (let volume = 1; volume < 10000; volume++) {
      if (isFree(volume)) return String(volume);
    }

    return "";
  }

  function toggle(book: SeriesCandidate) {
    if (slot !== undefined) {
      setChosen(new Map([[book.id, String(slot)]]));
      return;
    }

    setChosen((current) => {
      const next = new Map(current);

      if (next.has(book.id)) next.delete(book.id);
      else next.set(book.id, suggestVolume(book));

      return next;
    });
  }

  function setVolume(bookId: number, volume: string) {
    setChosen((current) => new Map(current).set(bookId, volume));
  }

  /* O que impede salvar o número de um livro; null se está certo. */
  function problemFor(bookId: number, volume: string) {
    if (slot !== undefined) return null;

    const number = parseVolumeNumber(volume);

    if (volume.trim() === "" || number === null) return "Número?";
    if (takenSet.has(number)) return "Ocupado";
    if (usedNumbers(bookId).has(number)) return "Repetido";

    return null;
  }

  return {
    chosen,
    toggle,
    setVolume,
    problemFor,
    hasProblem: [...chosen].some(([bookId, volume]) => problemFor(bookId, volume)),
  };
}
