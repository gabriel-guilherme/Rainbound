"use client";

import BigNumberInput from "@/components/books/forms/BigNumberInput";
import ChoiceChips from "@/components/books/forms/ChoiceChips";
import CreatorsField from "@/components/books/forms/CreatorsField";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import type { ContentType } from "@rainbound/db/enums";
import { typeOptions } from "@rainbound/core/books/labels";
import { SERIES_NAME_MAX } from "@rainbound/core/series/rules";

export type SeriesInfo = {
  name: string;
  creator: string;
  type: ContentType;
  totalVolumes: string;
};

/* "A série" no cadastro em lote: nome, autor, tipo e total de volumes. */
export default function SeriesInfoFields({
  value,
  onChange,
}: {
  value: SeriesInfo;
  onChange: (patch: Partial<SeriesInfo>) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col">
          <label htmlFor="series-name" className={labelClass}>Nome da série</label>
          <input
            id="series-name"
            name="name"
            required
            maxLength={SERIES_NAME_MAX}
            value={value.name}
            onChange={(event) => onChange({ name: event.target.value })}
            className={fieldClass}
          />
        </div>

        <CreatorsField
          id="series-creator"
          required
          value={value.creator}
          onChange={(creator) => onChange({ creator })}
        />
      </div>

      <ChoiceChips
        legend="Tipo"
        name="type"
        options={typeOptions}
        value={value.type}
        onChange={(type) => onChange({ type })}
      />

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl">
        <label htmlFor="series-total">A série tem</label>
        <BigNumberInput
          id="series-total"
          name="totalVolumes"
          min={1}
          placeholder="?"
          value={value.totalVolumes}
          onChange={(event) => onChange({ totalVolumes: event.target.value })}
        />
        <span>volumes</span>
        {!value.totalVolumes && <span className="text-sm text-contrast/60">Deixe ? se ainda está saindo</span>}
      </div>
    </>
  );
}
