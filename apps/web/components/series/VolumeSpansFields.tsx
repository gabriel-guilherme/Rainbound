import { Plus, X } from "lucide-react";

import BigNumberInput from "@/components/books/forms/BigNumberInput";
import { MAX_VOLUMES_PER_BATCH } from "@rainbound/core/series/rules";

import type { SeriesDraft } from "./useSeriesDraft";

/*
 * "Quantos volumes você tem?" e os intervalos ("Do volume 1 ao 3", "E do
 * volume 5 ao 7"). Com 0, numa série nova, ela entra sem volumes.
 * `adding`: volumes para uma série que já existe.
 */
export default function VolumeSpansFields({ draft, adding }: { draft: SeriesDraft; adding: boolean }) {
  const { single, multiple, empty, volumes, tooMany } = draft;
  /* Série vazia só vale ao criar; ao adicionar a uma que existe, 0 é engano. */
  const emptySeries = empty && !adding;
  const problem = tooMany
    ? `Até ${MAX_VOLUMES_PER_BATCH} de uma vez`
    : empty && adding
      ? "Escolha pelo menos um volume"
      : volumes.length === 0 && !empty
        ? "Confira os intervalos"
        : null;

  return (
    <>
      <input type="hidden" name="spans" value={JSON.stringify(empty ? [] : draft.parsedSpans)} />
      {emptySeries && <input type="hidden" name="empty" value="1" />}

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl">
        <label htmlFor="series-count">
          {adding ? "Quantos volumes você quer adicionar?" : "Quantos volumes você tem?"}
        </label>
        {multiple ? (
          <output id="series-count" className="font-display text-5xl font-extrabold leading-none text-contrast">
            {draft.count}
          </output>
        ) : (
          <BigNumberInput
            id="series-count"
            min={adding ? 1 : 0}
            value={draft.count}
            onChange={(event) => draft.setCount(event.target.value)}
          />
        )}
        {problem && <span className="text-sm text-danger">{problem}</span>}
      </div>

      {emptySeries && (
        <p className="text-sm font-normal text-contrast/70">
          A série entra na estante sem volumes. Os espaços aparecem na página dela, e você adiciona os volumes
          quando quiser.
        </p>
      )}

      {!empty && (
        <ul className="flex flex-col gap-3">
          {draft.spans.map((span, index) => (
            <li key={span.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xl">
              <span>{single ? "É o volume" : index === 0 ? "Do volume" : "E do volume"}</span>
              <BigNumberInput
                aria-label={single ? "Número do volume" : `Primeiro volume do intervalo ${index + 1}`}
                min={0}
                value={span.first}
                onChange={(event) => draft.setFirst(span.id, event.target.value)}
              />
              {!single && (
                <>
                  <span>ao</span>
                  <BigNumberInput
                    aria-label={`Último volume do intervalo ${index + 1}`}
                    min={0}
                    value={span.last}
                    onChange={(event) => draft.setLast(span.id, event.target.value)}
                  />
                </>
              )}
              {multiple && (
                <button
                  type="button"
                  onClick={() => draft.removeSpan(span.id)}
                  aria-label={`Tirar o intervalo ${index + 1}`}
                  className="flex size-8 cursor-pointer items-center justify-center self-center text-contrast/55 transition-colors hover:text-contrast"
                >
                  <X size={18} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!empty && draft.canAddSpan && (
        <button
          type="button"
          onClick={draft.addSpan}
          className="flex w-fit cursor-pointer items-center gap-1 border border-dashed border-contrast/35 px-2.5 py-1.5 text-xs text-contrast/85 transition-colors hover:border-contrast hover:text-contrast"
        >
          <Plus size={13} aria-hidden="true" /> Outro intervalo
        </button>
      )}
    </>
  );
}
