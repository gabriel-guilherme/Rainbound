"use client";

import { Layers, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { listMySeriesSlots } from "@/app/(main)/library/series/bookActions";
import type { ContentType } from "@rainbound/db/enums";
import { suggestSeriesSlot } from "@rainbound/core/series/match";
import { formatVolumeNumber, parseVolumeNumber } from "@rainbound/core/series/rules";
import type { SeriesSlots } from "@rainbound/core/series/server/series";

import SeriesSlotPicker from "./SeriesSlotPicker";

type SeriesPickerFieldProps = {
  /* Título e autor do formulário, para sugerir a série num clique. */
  title: string;
  creator: string;
  /* Série e volume já escolhidos (ex.: volume vindo do Explorar). */
  initial?: { seriesId: number; volume: string } | null;
  onSeriesTypeChange: (type: ContentType | null) => void;
};

/*
 * Campo "Série" do cadastro de um livro: vai no formulário como `seriesId`
 * e `volumeNumber`. Avisa o tipo da série escolhida (`onSeriesTypeChange`;
 * null sem série) para o formulário travar o tipo do livro no dela.
 * Enquanto não há série escolhida, o título e o autor sugerem uma.
 */
export default function SeriesPickerField({ title, creator, initial = null, onSeriesTypeChange }: SeriesPickerFieldProps) {
  const [series, setSeries] = useState<SeriesSlots[] | null>(null);
  const [value, setValue] = useState<{ seriesId: number | null; volume: string }>(
    initial ?? { seriesId: null, volume: "" },
  );

  useEffect(() => {
    listMySeriesSlots()
      .then((loaded) => {
        setSeries(loaded);
        /* Série já escolhida: o formulário trava o tipo do livro no dela, como ao escolher. */
        if (initial) onSeriesTypeChange(loaded.find((item) => item.id === initial.seriesId)?.type ?? null);
      })
      .catch(() => setSeries([]));
    // Só ao montar: `initial` é o valor de partida, não acompanha mudanças.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!series || series.length === 0) return null;

  function choose(next: { seriesId: number | null; volume: string }) {
    setValue(next);
    onSeriesTypeChange(series?.find((item) => item.id === next.seriesId)?.type ?? null);
  }

  const suggestion = value.seriesId === null ? suggestSeriesSlot(series, title, creator || null) : null;
  const suggested = suggestion ? series.find((item) => item.id === suggestion.seriesId) : undefined;
  const suggestedVolume = suggestion ? parseVolumeNumber(suggestion.volume) : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Mesmo visual dos chips de prateleira, logo acima no formulário. */}
      {suggestion && suggested && (
        <div className="flex flex-wrap items-center gap-2 text-sm font-normal">
          <span className="text-xs text-contrast/55">Sugestão:</span>
          <button
            type="button"
            onClick={() => {
              /* Sem número no título: o primeiro espaço livre, como ao escolher a série na lista. */
              const free = Array.from({ length: 10000 }, (_, index) => index + 1).find(
                (number) => !suggested.taken.some((slot) => slot.volume === number),
              );

              choose({ ...suggestion, volume: suggestion.volume || String(free ?? "") });
            }}
            title="Pôr o livro nesta série"
            className="inline-flex h-9 min-w-0 max-w-full cursor-pointer items-center gap-2 bg-darkest px-3 text-contrast/75 ring-1 ring-inset ring-contrast/15 transition-colors hover:text-contrast hover:ring-contrast/30"
          >
            <Layers size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">
              {suggested.name}
              {suggestedVolume !== null && ` · vol. ${formatVolumeNumber(suggestedVolume)}`}
            </span>
            <Plus size={14} aria-hidden="true" className="shrink-0 text-contrast/50" />
          </button>
        </div>
      )}

      <SeriesSlotPicker series={series} seriesId={value.seriesId} volume={value.volume} onChange={choose} />
      <input type="hidden" name="seriesId" value={value.seriesId ?? ""} />
      <input type="hidden" name="volumeNumber" value={value.seriesId ? value.volume : ""} />
    </div>
  );
}
