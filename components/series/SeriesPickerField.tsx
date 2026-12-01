"use client";

import { useEffect, useState } from "react";

import { listMySeriesSlots } from "@/app/(main)/library/series/actions";
import type { ContentType } from "@/generated/prisma/enums";
import type { SeriesSlots } from "@/lib/series/server";

import SeriesSlotPicker from "./SeriesSlotPicker";

/*
 * Campo "Série" do cadastro de um livro: vai no formulário como `seriesId`
 * e `volumeNumber`. Avisa o tipo da série escolhida (`onSeriesTypeChange`;
 * null sem série) para o formulário travar o tipo do livro no dela.
 */
export default function SeriesPickerField({
  onSeriesTypeChange,
}: {
  onSeriesTypeChange: (type: ContentType | null) => void;
}) {
  const [series, setSeries] = useState<SeriesSlots[] | null>(null);
  const [value, setValue] = useState<{ seriesId: number | null; volume: string }>({ seriesId: null, volume: "" });

  useEffect(() => {
    listMySeriesSlots()
      .then(setSeries)
      .catch(() => setSeries([]));
  }, []);

  if (!series || series.length === 0) return null;

  return (
    <div>
      <SeriesSlotPicker
        series={series}
        seriesId={value.seriesId}
        volume={value.volume}
        onChange={(next) => {
          setValue(next);

          onSeriesTypeChange(series.find((item) => item.id === next.seriesId)?.type ?? null);
        }}
      />
      <input type="hidden" name="seriesId" value={value.seriesId ?? ""} />
      <input type="hidden" name="volumeNumber" value={value.seriesId ? value.volume : ""} />
    </div>
  );
}
