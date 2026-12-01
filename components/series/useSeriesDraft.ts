"use client";

import { useState } from "react";

import { ReadingStatus } from "@/generated/prisma/enums";
import { bandsFromReadUntil, MAX_VOLUMES_PER_BATCH, statusForVolume, volumeRange } from "@/lib/series/rules";

function toNumber(value: string) {
  const number = Number(value);

  return value.trim() !== "" && Number.isInteger(number) ? number : NaN;
}

/*
 * Intervalo de volumes e leitura do cadastro em lote: os campos ("de",
 * "até", "li até", lendo o próximo) e o que sai deles (volumes, faixas de
 * status, contagem por status).
 */
export function useSeriesDraft(initial: { first: number; last: number }) {
  const [first, setFirst] = useState(String(initial.first));
  const [last, setLast] = useState(String(initial.last));
  const [readUntil, setReadUntil] = useState("");
  const [readingNext, setReadingNext] = useState(true);

  const firstNumber = toNumber(first);
  const lastNumber = toNumber(last);
  const volumes = volumeRange(firstNumber, lastNumber);
  const readUntilNumber = toNumber(readUntil);

  /* Volume seguinte ao "Li até", se está no intervalo: pergunta se já começou. */
  const nextToRead =
    !Number.isNaN(readUntilNumber) && volumes.includes(readUntilNumber + 1) ? readUntilNumber + 1 : null;

  const bands =
    Number.isNaN(readUntilNumber) || volumes.length === 0
      ? []
      : bandsFromReadUntil(firstNumber, lastNumber, readUntilNumber, readingNext);

  const counts = volumes.reduce<Record<ReadingStatus, number>>(
    (total, volume) => {
      total[statusForVolume(bands, volume)] += 1;
      return total;
    },
    { WANT_TO_READ: 0, READING: 0, READ: 0, ABANDONED: 0 },
  );

  return {
    first,
    setFirst,
    last,
    setLast,
    readUntil,
    setReadUntil,
    readingNext,
    setReadingNext,
    volumes,
    tooMany: volumes.length > MAX_VOLUMES_PER_BATCH,
    nextToRead,
    bands,
    counts,
  };
}
