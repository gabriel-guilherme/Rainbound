import BigNumberInput from "@/components/books/forms/BigNumberInput";
import SegmentedControl from "@/components/settings/SegmentedControl";

import type { SeriesDraft } from "./useSeriesDraft";

/* "Li até o volume N" e, se o seguinte está no lote, se já começou ele. */
export default function ReadingPointFields({ draft }: { draft: SeriesDraft }) {
  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2 text-xl">
        <label htmlFor="series-read-until">Li até o volume</label>
        <BigNumberInput
          id="series-read-until"
          min={0}
          placeholder="0"
          value={draft.readUntil}
          onChange={(event) => draft.setReadUntil(event.target.value)}
        />
      </div>

      {draft.nextToRead !== null && (
        <div className="flex flex-wrap items-center gap-3">
          <span>E o volume {draft.nextToRead}?</span>
          <SegmentedControl
            label={`Volume ${draft.nextToRead}`}
            options={[
              { value: "waiting", label: "Ainda não comecei" },
              { value: "reading", label: "Estou lendo" },
            ]}
            value={draft.readingNext ? "reading" : "waiting"}
            onChange={(choice) => draft.setReadingNext(choice === "reading")}
          />
        </div>
      )}
    </>
  );
}
