"use client";

import { useState, useTransition, type KeyboardEvent } from "react";

import { updateSeries } from "@/app/(main)/library/series/actions";
import type { ContentType } from "@/generated/prisma/enums";
import { formatCreators, joinCreators, parseCreatorsText } from "@/lib/books/creators";
import { typeOptions } from "@/lib/books/labels";
import { SERIES_NAME_MAX } from "@/lib/series/rules";

type SeriesFields = {
  id: number;
  name: string;
  creator: string | null;
  type: ContentType;
  totalVolumes: number | null;
};

const editableClass =
  "cursor-text outline-none transition-colors hover:bg-contrast/5 focus:bg-darkest/60 focus:outline-2 focus:outline-offset-2 focus:outline-interaction";

/* Enter confirma (sai do campo, que salva); Esc desfaz o que foi digitado. */
function handleKeys(event: KeyboardEvent<HTMLElement>, original: string) {
  if (event.key === "Enter") {
    event.preventDefault();
    event.currentTarget.blur();
  } else if (event.key === "Escape") {
    event.currentTarget.textContent = original;
    event.currentTarget.blur();
  }
}

/*
 * Cabeçalho da página da série com os próprios textos editáveis: clicar
 * no nome, no autor, no tipo ou no total e escrever; salva ao sair do
 * campo (updateSeries, que leva as mudanças para os volumes).
 */
export default function SeriesHeaderFields({ series }: { series: SeriesFields }) {
  const [saved, setSaved] = useState(series);
  const [total, setTotal] = useState(series.totalVolumes ? String(series.totalVolumes) : "");
  const [status, setStatus] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();

  function commit(patch: Partial<SeriesFields>, revert?: () => void) {
    const next = { ...saved, ...patch };

    if (
      next.name === saved.name &&
      next.creator === saved.creator &&
      next.type === saved.type &&
      next.totalVolumes === saved.totalVolumes
    ) {
      return;
    }

    setStatus(null);

    startTransition(async () => {
      const result = await updateSeries({ ...next, renameVolumes: true });

      if (result.error) {
        revert?.();
        setStatus({ text: result.error, error: true });
        return;
      }

      setSaved(next);
      setStatus({ text: "Salvo", error: false });
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <p className="flex flex-wrap items-center gap-x-3 text-xs uppercase tracking-widest text-contrast/70">
        <span>
          Série ·{" "}
          <select
            aria-label="Tipo da série"
            title="Clique para mudar o tipo"
            value={saved.type}
            onChange={(event) => commit({ type: event.target.value as ContentType })}
            className={`${editableClass} -mx-1 appearance-none bg-transparent px-1 uppercase tracking-widest`}
          >
            {typeOptions.map((option) => (
              <option key={option.value} value={option.value} className="bg-primary normal-case tracking-normal">
                {option.label}
              </option>
            ))}
          </select>
        </span>

        <span aria-live="polite" className={`normal-case tracking-normal ${status?.error ? "text-danger" : "text-contrast/60"}`}>
          {isPending ? "Salvando..." : status?.text}
        </span>
      </p>

      {/*
        * key: o texto editável é mexido direto no DOM; ao salvar, o elemento
        * remonta com o valor novo em vez de o React tentar conciliar.
        */}
      <h1
        key={`name-${saved.name}`}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        role="textbox"
        aria-label="Nome da série"
        title="Clique para editar"
        spellCheck={false}
        onKeyDown={(event) => handleKeys(event, saved.name)}
        onBlur={(event) => {
          const element = event.currentTarget;
          const name = (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, SERIES_NAME_MAX);

          if (!name) {
            element.textContent = saved.name;
            return;
          }

          element.textContent = name;
          commit({ name }, () => {
            element.textContent = saved.name;
          });
        }}
        className={`${editableClass} title-shelf -mx-1 break-words px-1 text-5xl text-contrast sm:text-8xl`}
      >
        {saved.name}
      </h1>

      <p className="flex flex-wrap items-baseline gap-x-1 text-contrast/75">
        <span
          key={`creator-${saved.creator}`}
          contentEditable="plaintext-only"
          suppressContentEditableWarning
          role="textbox"
          aria-label="Autores da série (separe por vírgula)"
          title="Clique para editar; vários autores, separe por vírgula"
          spellCheck={false}
          onKeyDown={(event) => handleKeys(event, formatCreators(saved.creator))}
          onBlur={(event) => {
            const element = event.currentTarget;
            const creator = joinCreators(parseCreatorsText(element.textContent ?? ""));

            if (!creator) {
              element.textContent = formatCreators(saved.creator);
              return;
            }

            element.textContent = formatCreators(creator);
            commit({ creator }, () => {
              element.textContent = formatCreators(saved.creator);
            });
          }}
          className={`${editableClass} -mx-1 px-1`}
        >
          {formatCreators(saved.creator)}
        </span>
        <span aria-hidden="true">·</span>
        <input
          aria-label="Total de volumes (vazio: em andamento)"
          title="Clique para editar"
          type="number"
          min={1}
          inputMode="numeric"
          placeholder="?"
          value={total}
          onChange={(event) => setTotal(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setTotal(saved.totalVolumes ? String(saved.totalVolumes) : "");
              event.currentTarget.blur();
            }
          }}
          onBlur={() => {
            const number = Number(total);
            const totalVolumes = total.trim() && Number.isInteger(number) && number > 0 ? number : null;

            setTotal(totalVolumes ? String(totalVolumes) : "");
            commit({ totalVolumes }, () => setTotal(saved.totalVolumes ? String(saved.totalVolumes) : ""));
          }}
          style={{ width: `${Math.max(total.length, 1) + 1.5}ch` }}
          className={`${editableClass} appearance-none bg-transparent text-center tabular-nums [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`}
        />
        <span>{total ? "volumes" : "volumes · em andamento"}</span>
      </p>
    </div>
  );
}
