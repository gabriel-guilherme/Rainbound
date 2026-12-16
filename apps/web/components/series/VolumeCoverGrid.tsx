"use client";

import { Check } from "lucide-react";
import Image from "next/image";

import { formatVolumeNumber } from "@rainbound/core/series/rules";

import type { CoverSearchStatus } from "./useVolumeCovers";

export type VolumeCoverItem = {
  volume: number;
  fallback: string | null;
  found: string | undefined;
  chosen: boolean;
};

type VolumeCoverGridProps = {
  items: VolumeCoverItem[];
  status: CoverSearchStatus;
  checked: number;
  onToggle: (volume: number) => void;
};

/*
 * Grade das capas de cada volume: a achada (marcada para usar) ou, sem
 * ela, a que fica. Clicar numa achada liga e desliga o uso dela.
 */
export default function VolumeCoverGrid({ items, status, checked, onToggle }: VolumeCoverGridProps) {
  const foundCount = items.filter((item) => item.found).length;

  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="text-xs text-contrast/65">
        {status === "searching" && `Buscando… ${checked} de ${items.length} volumes vistos · ${foundCount} capas achadas`}
        {status === "done" &&
          (foundCount === 0
            ? "Nenhuma capa de volume achada. Os volumes ficam com a capa de sempre."
            : `${foundCount} de ${items.length} capas achadas. Clique numa capa para não usá-la.`)}
        {status === "error" && "A busca de capas falhou. Tente de novo."}
      </p>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-2">
        {items.map((item) => {
          const number = formatVolumeNumber(item.volume);
          const showFound = Boolean(item.found);
          const src = item.found ?? item.fallback;

          return (
            <li key={item.volume}>
              <button
                type="button"
                disabled={!showFound}
                onClick={() => onToggle(item.volume)}
                aria-pressed={showFound ? item.chosen : undefined}
                aria-label={
                  showFound
                    ? `Volume ${number}: ${item.chosen ? "usar a capa achada" : "não usar a capa achada"}`
                    : `Volume ${number}: sem capa achada`
                }
                className="group flex w-full flex-col gap-1 text-left enabled:cursor-pointer"
              >
                <span
                  className={[
                    "relative block aspect-[7/10] w-full overflow-hidden bg-darkest",
                    showFound && item.chosen ? "ring-2 ring-status-read" : "",
                  ].join(" ")}
                >
                  {src ? (
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="68px"
                      className={[
                        "object-cover transition-opacity",
                        !showFound || !item.chosen ? "opacity-35" : "",
                      ].join(" ")}
                    />
                  ) : (
                    <span className="absolute inset-0 border-2 border-dashed border-contrast/20" />
                  )}
                  <span className="absolute bottom-0 left-0 bg-darkest/80 px-1.5 font-display text-base font-extrabold leading-tight text-contrast">
                    {number}
                  </span>
                  {showFound && item.chosen && (
                    <span className="absolute right-1 top-1 flex size-5 items-center justify-center bg-status-read text-primary">
                      <Check size={14} strokeWidth={3} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-contrast/60">
                  {showFound ? (item.chosen ? "Achada" : "Não usar") : status === "searching" ? "…" : "Sem capa"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
