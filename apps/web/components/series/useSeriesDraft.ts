"use client";

import { useRef, useState } from "react";

import { ReadingStatus } from "@rainbound/db/enums";
import {
  bandsForBatch,
  MAX_VOLUME_SPANS,
  nextVolumeAfter,
  statusForVolume,
  volumesFromSpans,
} from "@rainbound/core/series/batch";
import { MAX_VOLUMES_PER_BATCH } from "@rainbound/core/series/rules";

function toNumber(value: string) {
  const number = Number(value);

  return value.trim() !== "" && Number.isInteger(number) ? number : NaN;
}

/* Um intervalo como está nos campos (texto, para deixar apagar e reescrever). */
export type SpanDraft = { id: number; first: string; last: string };

/*
 * Volumes e leitura do cadastro em lote: os campos (quantos, os intervalos
 * "do volume X ao Y", "li até", lendo o próximo) e o que sai deles
 * (volumes, faixas de status, contagem por status).
 *
 * Com um intervalo só, a quantidade e o intervalo andam juntos: mudar a
 * quantidade ou o primeiro move o último; mudar o último muda a
 * quantidade. Com mais de um, a quantidade é a soma deles. Quantidade 0
 * (`empty`): a série entra sem volumes.
 */
export function useSeriesDraft(initial: { first: number; last: number }) {
  const [spans, setSpans] = useState<SpanDraft[]>([
    { id: 0, first: String(initial.first), last: String(initial.last) },
  ]);
  const [count, setCountValue] = useState(String(Math.max(initial.last - initial.first + 1, 1)));
  const [readUntil, setReadUntil] = useState("");
  const [readingNext, setReadingNext] = useState(true);
  const nextId = useRef(1);

  const multiple = spans.length > 1;
  const empty = !multiple && count.trim() === "0";
  /* Um volume só: o último é o próprio primeiro. */
  const single = !multiple && count.trim() === "1";
  const parsed = spans.map((span) => {
    const first = toNumber(span.first);
    return { first, last: single ? first : toNumber(span.last) };
  });
  const volumes = empty ? [] : volumesFromSpans(parsed);
  /* A quantidade pedida passa do limite mesmo quando o intervalo ainda não fecha. */
  const requested = multiple ? volumes.length : toNumber(count);
  const tooMany = volumes.length > MAX_VOLUMES_PER_BATCH || requested > MAX_VOLUMES_PER_BATCH;

  function updateSpan(id: number, patch: Partial<SpanDraft>) {
    setSpans((current) => current.map((span) => (span.id === id ? { ...span, ...patch } : span)));
  }

  function rangeSize(span: SpanDraft) {
    const start = toNumber(span.first);
    const end = toNumber(span.last);

    return !Number.isNaN(start) && !Number.isNaN(end) && end >= start ? end - start + 1 : null;
  }

  function setCount(value: string) {
    const amount = toNumber(value);
    const span = spans[0];
    const start = toNumber(span.first);

    setCountValue(value);
    if (!multiple && amount >= 1 && amount <= MAX_VOLUMES_PER_BATCH && !Number.isNaN(start)) {
      updateSpan(span.id, { last: String(start + amount - 1) });
    }
  }

  function setFirst(id: number, value: string) {
    const start = toNumber(value);
    const amount = toNumber(count);

    if (!multiple && amount >= 1 && amount <= MAX_VOLUMES_PER_BATCH && !Number.isNaN(start)) {
      updateSpan(id, { first: value, last: String(start + amount - 1) });
    } else {
      updateSpan(id, { first: value });
    }
  }

  function setLast(id: number, value: string) {
    const span = spans.find((item) => item.id === id);
    const size = span ? rangeSize({ ...span, last: value }) : null;

    updateSpan(id, { last: value });
    if (!multiple && size !== null) setCountValue(String(size));
  }

  /*
   * O novo começa dois depois do maior volume (deixa um buraco, que é o
   * motivo de ter outro). Com um volume só, ele vira "do X ao X".
   */
  function addSpan() {
    if (spans.length >= MAX_VOLUME_SPANS) return;

    const ends = parsed.flatMap((span) => (Number.isNaN(span.last) ? [] : [span.last]));
    const start = ends.length ? Math.max(...ends) + 2 : 1;

    setSpans((current) => [
      ...current.map((span, index) => (single && index === 0 ? { ...span, last: span.first } : span)),
      { id: nextId.current++, first: String(start), last: String(start) },
    ]);
  }

  function removeSpan(id: number) {
    const rest = spans.filter((span) => span.id !== id);

    if (rest.length === 0) return;
    setSpans(rest);

    const size = rest.length === 1 ? rangeSize(rest[0]) : null;

    if (size !== null) setCountValue(String(size));
  }

  const readUntilNumber = toNumber(readUntil);
  const hasReadUntil = !Number.isNaN(readUntilNumber);

  const nextToRead = hasReadUntil ? nextVolumeAfter(volumes, readUntilNumber) : null;
  const bands = hasReadUntil ? bandsForBatch(volumes, readUntilNumber, readingNext) : [];

  const counts = volumes.reduce<Record<ReadingStatus, number>>(
    (total, volume) => {
      total[statusForVolume(bands, volume)] += 1;
      return total;
    },
    { WANT_TO_READ: 0, READING: 0, READ: 0, ABANDONED: 0 },
  );

  return {
    spans,
    parsedSpans: parsed,
    multiple,
    single,
    empty,
    canAddSpan: spans.length < MAX_VOLUME_SPANS,
    count: multiple ? String(volumes.length) : count,
    setCount,
    setFirst,
    setLast,
    addSpan,
    removeSpan,
    readUntil,
    setReadUntil,
    readingNext,
    setReadingNext,
    volumes,
    tooMany,
    nextToRead,
    bands,
    counts,
  };
}

export type SeriesDraft = ReturnType<typeof useSeriesDraft>;
