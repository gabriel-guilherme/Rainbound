"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";

import { logChapterProgress } from "@/app/(main)/library/[id]/actions";
import { formatChapter, MAX_CHAPTER, parseChapter } from "@/lib/chapters/rules";

/*
 * Marcador do modo capítulo (aba Leitura): "Parei no capítulo N", com − / +,
 * +5 e "Li até o último". Mesmo visual do registro por página
 * (LogReadingForm). Fica dentro do formulário da página do livro: sem
 * <form> próprio e sem `name`, para não entrar no salvamento dos detalhes.
 */

type ChapterLogFormProps = {
  bookId: number;
  readChapter: number | null;
  latest: number | null;
};

const bareNumberClass =
  "bg-transparent text-center text-contrast outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";

const stepButtonClass =
  "flex size-12 shrink-0 items-center justify-center text-contrast ring-1 ring-inset ring-contrast/25 transition-colors hover:bg-contrast/10 hover:text-danger disabled:opacity-40";

const chipClass =
  "btn-shelf px-3 py-1.5 text-base text-contrast ring-1 ring-inset ring-contrast/25 hover:bg-contrast/10 disabled:opacity-40";

export default function ChapterLogForm({ bookId, readChapter, latest }: ChapterLogFormProps) {
  const [value, setValue] = useState(String(readChapter ?? 0));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const current = Number(value) || 0;
  const newCount = latest === null ? 0 : Math.max(0, Math.floor(latest) - Math.floor(readChapter ?? 0));
  const percent = latest ? Math.min(Math.round((current / latest) * 100), 100) : 0;

  function adjust(step: number) {
    setValue(String(Math.min(Math.max(Math.floor(current) + step, 0), MAX_CHAPTER)));
    setSaved(false);
    setError("");
  }

  function save(raw = value) {
    const chapter = parseChapter(raw);

    if (chapter === null) {
      setError(`O capítulo precisa estar entre 0 e ${formatChapter(MAX_CHAPTER)}.`);
      return;
    }

    setError("");

    startTransition(async () => {
      try {
        await logChapterProgress(bookId, chapter);
        setSaved(true);
      } catch {
        setError("Não foi possível salvar. Tente de novo.");
      }
    });
  }

  function catchUp() {
    if (latest === null) return;

    setValue(String(latest));
    save(String(latest));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      save();
    }
  }

  return (
    <section aria-label="Registrar capítulo" className="flex w-full flex-col gap-6 pt-2 text-contrast">
      <div className="flex items-center justify-center gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => adjust(-1)}
          disabled={isPending || current <= 0}
          aria-label="Um capítulo a menos"
          className={stepButtonClass}
        >
          <Minus size={22} aria-hidden="true" />
        </button>

        <div className="flex min-w-0 flex-col items-center">
          <label htmlFor="chapter-value" className="text-xs uppercase tracking-[0.2em] text-contrast/60">
            Parei no capítulo
          </label>

          <input
            id="chapter-value"
            type="number"
            inputMode="decimal"
            min={0}
            max={MAX_CHAPTER}
            step="any"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
            }}
            onFocus={(e) => e.currentTarget.select()}
            onKeyDown={handleKeyDown}
            style={{ width: `${Math.max(value.length, 1) + 0.5}ch` }}
            className={`${bareNumberClass} title-shelf border-b-2 border-transparent text-7xl transition-colors hover:border-contrast/20 focus:border-danger sm:text-8xl`}
          />

          <p className="mt-1 text-sm text-contrast/60">
            {latest === null
              ? "Anote o último lançado em Publicação para ver os novos."
              : `de ${formatChapter(latest)} lançados`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => adjust(1)}
          disabled={isPending || current >= MAX_CHAPTER}
          aria-label="Um capítulo a mais"
          className={stepButtonClass}
        >
          <Plus size={22} aria-hidden="true" />
        </button>
      </div>

      {latest !== null && (
        <div
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Capítulos lidos dos lançados"
          className="h-3 bg-contrast/15"
        >
          <div className="h-full bg-danger transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => adjust(5)} disabled={isPending} className={chipClass}>
            +5
          </button>

          {latest !== null && (
            <button type="button" onClick={catchUp} disabled={isPending} className={chipClass}>
              Li até o último ({formatChapter(latest)})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => save()}
          disabled={isPending}
          className="btn-shelf bg-danger text-primary shadow-[4px_4px_0_var(--color-shadow)] hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Salvando..." : "Salvar"}
        </button>
      </div>

      <p role="status" aria-live="polite" className={`text-sm ${error ? "text-danger" : "text-contrast/60"}`}>
        {error ||
          (saved
            ? "Capítulo salvo."
            : newCount > 0
              ? `${newCount === 1 ? "Saiu 1 capítulo" : `Saíram ${newCount} capítulos`} desde o último que você leu.`
              : latest !== null
                ? "Você está em dia."
                : "")}
      </p>
    </section>
  );
}
