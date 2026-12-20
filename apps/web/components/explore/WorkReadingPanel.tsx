import { formatDays } from "@rainbound/core/streak/rules";
import { plural } from "@rainbound/core/works/rules";
import type { ExploreWorkPage } from "@rainbound/core/works/server/workPage";

import WorkPanel from "./WorkPanel";

/* Página da obra: lendo agora, tempo até terminar e quem termina (cada um só se houver dado). */
export default function WorkReadingPanel({ work }: { work: ExploreWorkPage }) {
  const facts = [
    work.readingNow.count > 0 && {
      label: "Lendo agora",
      value: plural(work.readingNow.count, "pessoa", "pessoas"),
      detail: work.readingNow.averageProgress !== null ? `em média em ${work.readingNow.averageProgress}%` : null,
    },
    work.finishDays && {
      label: "Tempo para terminar",
      value: formatDays(work.finishDays.median),
      detail: `mediana de ${plural(work.finishDays.samples, "leitura", "leituras")}`,
    },
    work.completion && {
      label: "Quem termina",
      value: `${work.completion.rate}%`,
      detail:
        work.completion.abandoned > 0
          ? `${plural(work.completion.abandoned, "abandonou", "abandonaram")}${
              work.completion.abandonedAt !== null ? `, em média em ${work.completion.abandonedAt}%` : ""
            }`
          : "ninguém abandonou",
    },
  ].filter((fact): fact is { label: string; value: string; detail: string | null } => Boolean(fact));

  return (
    <WorkPanel id="leitura" title="Como as pessoas leem">
      {facts.length === 0 ? (
        <p className="text-sm text-contrast/65">Ainda não há leituras suficientes para contar.</p>
      ) : (
        <dl className="flex flex-col gap-3">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-contrast/10 pt-3 first:border-t-0 first:pt-0"
            >
              <dt className="text-[11px] uppercase tracking-[0.2em] text-contrast/70">{fact.label}</dt>
              <dd className="text-right">
                <span className="title-shelf text-2xl text-contrast">{fact.value}</span>
                {fact.detail && <span className="block text-xs text-contrast/65">{fact.detail}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </WorkPanel>
  );
}
