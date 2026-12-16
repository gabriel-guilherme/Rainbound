"use client";

import { useState, useTransition } from "react";

import { updateChapterRelease } from "@/app/(main)/library/[id]/progressActions";
import { labelClass } from "@/components/common/fieldStyles";
import SelectMenu from "@/components/common/SelectMenu";
import {
  formatChapter,
  releaseStatusOptions,
  WEEKDAY_LABELS,
} from "@rainbound/core/chapters/rules";
import { ReleaseStatus } from "@rainbound/db/enums";

/*
 * Quadro "Publicação" do modo capítulo: situação, dia de lançamento e
 * último capítulo lançado. Salva ao mudar (o número, ao sair do campo ou
 * com Enter). Sem `name`: fica fora do salvamento dos detalhes.
 */

type ChapterReleasePanelProps = {
  bookId: number;
  releaseStatus: ReleaseStatus | null;
  releaseWeekday: number | null;
  latestChapter: number | null;
  latestChapterAt: Date | null;
  latestEstimate: number | null;
};

const fieldClass =
  "h-10 bg-darkest px-3 text-sm text-contrast ring-1 ring-inset ring-contrast/25 outline-none focus:ring-danger";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });

export default function ChapterReleasePanel({
  bookId,
  releaseStatus,
  releaseWeekday,
  latestChapter,
  latestChapterAt,
  latestEstimate,
}: ChapterReleasePanelProps) {
  const [status, setStatus] = useState(releaseStatus);
  const [weekday, setWeekday] = useState(releaseWeekday === null ? "" : String(releaseWeekday));
  const [latest, setLatest] = useState(latestEstimate === null ? "" : String(latestEstimate));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const estimated = latestEstimate !== null && latestEstimate !== latestChapter;

  function save(next: { status?: ReleaseStatus | null; weekday?: string; latest?: string }) {
    setError("");

    startTransition(async () => {
      try {
        await updateChapterRelease(bookId, {
          releaseStatus: next.status !== undefined ? next.status : status,
          releaseWeekday: next.weekday ?? weekday,
          /* Sem mexer no número, mantém o anotado (e a data dele). */
          latestChapter: next.latest ?? (latestChapter === null ? "" : latestChapter),
        });
      } catch {
        setError("Não foi possível salvar. Confira o número e tente de novo.");
      }
    });
  }

  function saveLatest() {
    if (latest === (latestEstimate === null ? "" : String(latestEstimate))) return;

    save({ latest });
  }

  return (
    <section
      aria-label="Publicação"
      className="flex flex-col gap-4 bg-primary p-5 text-contrast"
      aria-busy={isPending}
    >
      <h3 className="text-xs uppercase tracking-[0.2em] text-contrast/60">Publicação</h3>

      <fieldset className="flex flex-col">
        <legend className={labelClass}>Situação</legend>

        <div className="flex flex-wrap gap-2">
          {releaseStatusOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={status === option.value}
              onClick={() => {
                setStatus(option.value);
                save({ status: option.value });
              }}
              className="h-9 px-3 text-sm text-contrast/80 ring-1 ring-inset ring-contrast/20 transition-colors hover:text-contrast aria-pressed:bg-contrast aria-pressed:text-primary aria-pressed:ring-contrast"
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {status === ReleaseStatus.ONGOING && (
        <div className="flex flex-col">
          <label htmlFor="release-weekday" className={labelClass}>Sai toda</label>

          <SelectMenu
            id="release-weekday"
            options={[
              { value: "", label: "Sem dia certo" },
              ...WEEKDAY_LABELS.map((label, day) => ({ value: String(day), label })),
            ]}
            value={weekday}
            onChange={(next) => {
              setWeekday(next);
              save({ weekday: next });
            }}
            wrapperClassName="flex w-full"
            className={fieldClass}
          />
        </div>
      )}

      <div className="flex flex-col">
        <label htmlFor="release-latest" className={labelClass}>
          {status === ReleaseStatus.FINISHED ? "Último capítulo da obra" : "Último capítulo lançado"}
        </label>

        <input
          id="release-latest"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="Ex.: 145"
          value={latest}
          onChange={(e) => setLatest(e.target.value)}
          onBlur={saveLatest}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              saveLatest();
            }
          }}
          className={fieldClass}
        />
      </div>

      <p role="status" aria-live="polite" className={`text-xs ${error ? "text-danger" : "text-contrast/60"}`}>
        {error ||
          (estimated && latestChapter !== null && latestChapterAt
            ? `Estimado pelo dia de lançamento (você anotou ${formatChapter(latestChapter)} em ${dateFormatter.format(latestChapterAt)}). Corrija quando quiser.`
            : "Com o dia de lançamento, o site conta os capítulos novos sozinho.")}
      </p>
    </section>
  );
}
