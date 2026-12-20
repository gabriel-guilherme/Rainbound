"use client";

import { Check, Layers } from "lucide-react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { typeLabel } from "@rainbound/core/books/labels";
import { formatVolumeNumber, parseVolumeNumber } from "@rainbound/core/series/rules";
import type { SeriesSlots } from "@rainbound/core/series/server/series";

/* Espaços mostrados na grade; números além disso vão pelo campo "Outro número". */
const MAX_SLOTS = 120;

type SeriesSlotPickerProps = {
  series: SeriesSlots[];
  seriesId: number | null;
  /* Texto do número (aceita "10,5"). */
  volume: string;
  onChange: (value: { seriesId: number | null; volume: string }) => void;
  /* Livro sendo editado: o espaço dele conta como livre. */
  bookId?: number;
};

/*
 * Escolha da série e do espaço do livro nela: a grade mostra os números
 * da série, com os ocupados marcados, para o livro entrar na ordem certa.
 */
export default function SeriesSlotPicker({ series, seriesId, volume, onChange, bookId }: SeriesSlotPickerProps) {
  const selected = series.find((item) => item.id === seriesId) ?? null;
  const taken = new Map(
    (selected?.taken ?? []).filter((slot) => slot.bookId !== bookId).map((slot) => [slot.volume, slot.title]),
  );
  const highest = Math.max(0, ...[...taken.keys()].map(Math.floor));
  const end = Math.min(Math.max(selected?.totalVolumes ?? 0, highest + 1, 1), MAX_SLOTS);
  const chosen = parseVolumeNumber(volume);
  const chosenTaken = chosen !== null && taken.has(chosen);

  function chooseSeries(id: number | null) {
    const next = series.find((item) => item.id === id);
    const free = next
      ? Array.from({ length: MAX_SLOTS }, (_, i) => i + 1).find(
          (n) => !next.taken.some((slot) => slot.volume === n && slot.bookId !== bookId),
        )
      : undefined;

    onChange({ seriesId: id, volume: free ? String(free) : "" });
  }

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col">
        <legend className={labelClass}>Série</legend>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1 scrollbar-thin">
          {series.map((item) => {
            const isOn = item.id === seriesId;

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isOn}
                onClick={() => chooseSeries(isOn ? null : item.id)}
                className={`inline-flex h-9 max-w-full cursor-pointer items-center gap-2 px-3 text-sm font-normal transition-colors ${
                  isOn
                    ? "bg-contrast text-primary"
                    : "bg-darkest text-contrast/75 ring-1 ring-inset ring-contrast/15 hover:text-contrast hover:ring-contrast/30"
                }`}
              >
                {isOn ? (
                  <Check size={14} aria-hidden="true" className="shrink-0" />
                ) : (
                  <Layers size={14} aria-hidden="true" className="shrink-0 text-contrast/50" />
                )}
                <span className="truncate">{item.name}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {selected && (
        <fieldset className="flex flex-col gap-3">
          <legend className={labelClass}>Qual volume</legend>

          {/* Séries longas rolam dentro da grade em vez de esticar a página. */}
          <div className="grid max-h-60 grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1 overflow-y-auto pr-1 scrollbar-thin">
            {Array.from({ length: end }, (_, index) => index + 1).map((number) => {
              const takenBy = taken.get(number);
              const isChosen = chosen === number;

              return (
                <button
                  key={number}
                  type="button"
                  disabled={Boolean(takenBy)}
                  onClick={() => onChange({ seriesId, volume: String(number) })}
                  aria-pressed={isChosen}
                  aria-label={takenBy ? `Volume ${number}, ocupado por ${takenBy}` : `Volume ${number}`}
                  title={takenBy ? `Ocupado: ${takenBy}` : `Volume ${number}`}
                  className={[
                    "flex h-10 shrink-0 items-center justify-center font-display text-lg font-extrabold tabular-nums transition-colors",
                    takenBy
                      ? "cursor-not-allowed bg-secondary/60 text-contrast/35 line-through"
                      : isChosen
                        ? "cursor-pointer bg-contrast text-primary"
                        : "cursor-pointer border border-dashed border-contrast/30 text-contrast/80 hover:border-contrast hover:text-contrast",
                  ].join(" ")}
                >
                  {number}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm font-normal">
            <label htmlFor="series-volume-other">Outro número</label>
            <input
              id="series-volume-other"
              inputMode="decimal"
              placeholder="ex.: 10,5"
              value={volume}
              onChange={(event) => onChange({ seriesId, volume: event.target.value })}
              aria-invalid={chosenTaken || (volume.trim() !== "" && chosen === null)}
              className={`${fieldClass.replace("w-full ", "")} h-10 w-24 text-center aria-invalid:border-danger`}
            />
            <span className={`text-xs ${chosenTaken ? "text-danger" : "text-contrast/60"}`}>
              {chosenTaken
                ? "Esse volume já está ocupado."
                : chosen !== null
                  ? `Entra como volume ${formatVolumeNumber(chosen)} · tipo ${typeLabel[selected.type].toLowerCase()}, como a série`
                  : "Escolha um espaço livre ou digite o número."}
            </span>
          </div>
        </fieldset>
      )}
    </div>
  );
}
