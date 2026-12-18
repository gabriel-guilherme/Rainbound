"use client";

import { X } from "lucide-react";

import { statusLabel } from "@rainbound/core/books/labels";
import type { ReadingStatus } from "@rainbound/db/enums";

import StatusMark from "./StatusMark";

const chipClass = "flex h-8 cursor-pointer items-center gap-2 bg-contrast/15 px-2.5 text-[13px] text-contrast";

/*
 * Celular: os filtros ligados embaixo da barra (a gaveta os esconde), cada
 * um com o × que o tira.
 */
export default function ActiveFilterChips({
  status,
  hideSeries,
  marker,
  onClearStatus,
  onClearHideSeries,
}: {
  status?: ReadingStatus;
  hideSeries?: boolean;
  marker: "dot" | "ribbon";
  onClearStatus: () => void;
  onClearHideSeries: () => void;
}) {
  if (!status && !hideSeries) return null;

  return (
    <div className="flex basis-full flex-wrap gap-1.5 sm:hidden">
      {status && (
        <button
          type="button"
          onClick={onClearStatus}
          aria-label={`Tirar o filtro ${statusLabel[status]}`}
          className={chipClass}
        >
          <StatusMark status={status} marker={marker} />
          {statusLabel[status]}
          <X size={13} aria-hidden="true" />
        </button>
      )}
      {hideSeries && (
        <button type="button" onClick={onClearHideSeries} aria-label="Tirar o filtro Sem séries" className={chipClass}>
          Sem séries
          <X size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
