"use client";

import { useActionState, useEffect, useState } from "react";

import { addWorkToMySeries, type ShelfActionState } from "@/app/(main)/explorar/actions";
import { listMySeriesSlots } from "@/app/(main)/library/series/bookActions";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import SeriesSlotPicker from "@/components/series/SeriesSlotPicker";
import type { ContentType } from "@rainbound/db/enums";
import { parseVolumeNumber } from "@rainbound/core/series/rules";
import type { SeriesSlots } from "@rainbound/core/series/server/series";

/*
 * "Adicionar a uma série sua" na janela de um volume do Explorar, com a
 * mesma escolha de série e espaço do cadastro e da edição de um livro
 * (SeriesSlotPicker): só as séries da pessoa do mesmo tipo; já vem a ligada
 * a esta série do Explorar, no número do volume se ele estiver livre.
 */
export default function AddToMySeriesForm({
  workId,
  volumeNumber,
  type,
  linkedSeriesId,
}: {
  workId: number;
  volumeNumber: number | null;
  type: ContentType;
  linkedSeriesId: number | null;
}) {
  const [state, action] = useActionState<ShelfActionState, FormData>(addWorkToMySeries, {});
  const [series, setSeries] = useState<SeriesSlots[] | null>(null);
  const [value, setValue] = useState<{ seriesId: number | null; volume: string }>({ seriesId: null, volume: "" });

  useEffect(() => {
    listMySeriesSlots()
      .then((all) => {
        const sameType = all.filter((item) => item.type === type);
        const linked = sameType.find((item) => item.id === linkedSeriesId);

        setSeries(sameType);

        if (linked) {
          const free = volumeNumber !== null && !linked.taken.some((slot) => slot.volume === volumeNumber);
          setValue({ seriesId: linked.id, volume: free ? String(volumeNumber) : "" });
        }
      })
      .catch(() => setSeries([]));
  }, [type, linkedSeriesId, volumeNumber]);

  if (series === null) {
    return <div aria-hidden="true" className="h-24 animate-pulse bg-contrast/5" />;
  }

  if (series.length === 0) return null;

  const ready = value.seriesId !== null && parseVolumeNumber(value.volume) !== null;

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-contrast/10 pt-4">
      <input type="hidden" name="workId" value={workId} />
      <input type="hidden" name="seriesId" value={value.seriesId ?? ""} />
      <input type="hidden" name="volumeNumber" value={value.seriesId ? value.volume : ""} />

      <h3 className="text-xs font-medium uppercase tracking-widest text-contrast/55">Adicionar a uma série sua</h3>

      <SeriesSlotPicker series={series} seriesId={value.seriesId} volume={value.volume} onChange={setValue} />

      {ready && (
        <SubmitButton pendingLabel="Adicionando..." className="self-start">
          Adicionar à série
        </SubmitButton>
      )}

      <FormError message={state.error} size="xs" />
    </form>
  );
}
