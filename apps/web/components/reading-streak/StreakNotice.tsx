"use client";

import { useEffect, type CSSProperties } from "react";
import { Droplet } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { formatDays, STREAK_MILESTONES, type StreakSummary } from "@rainbound/core/streak/rules";

import { useStreak } from "./useStreak";

/* Some sozinho depois disso. */
const AUTO_DISMISS_MS = 8000;

/*
 * Riscos da chuva do marco: posição (% da largura) e quanto do ciclo de
 * queda (950 ms, .milestone-drop) já passou. Os atrasos repartem o ciclo
 * por igual (um risco a cada ~53 ms), em ordem salteada para dois seguidos
 * não caírem lado a lado: chuva constante, sem ondas. Negativos para já
 * começar chovendo.
 */
const MILESTONE_RAIN = [
  [4, 0], [9, 371], [15, 742], [20, 159], [26, 530], [31, 901], [37, 318], [42, 689], [48, 106],
  [53, 477], [59, 848], [64, 265], [70, 636], [75, 53], [81, 424], [86, 795], [92, 212], [97, 583],
] as const;

type StreakNoticeProps = {
  initial: StreakSummary;
  /* Posição (relative, fixed...: a chuva do marco se apoia nela) */
  className?: string;
};

/*
 * Aviso "Dia garantido!" quando a meta de hoje é batida nesta aba. Entra
 * descendo e, ao fechar (botão ou tempo), sobe e some; num marco da
 * sequência (7, 30, 50... dias), chove no aviso até ele sumir.
 */
export default function StreakNotice({ initial, className = "relative" }: StreakNoticeProps) {
  const { summary, justMet, dismissJustMet } = useStreak(initial);

  useEffect(() => {
    if (!justMet) return;

    const timeout = setTimeout(dismissJustMet, AUTO_DISMISS_MS);

    return () => clearTimeout(timeout);
  }, [justMet, dismissJustMet]);

  const isMilestone = STREAK_MILESTONES.includes(summary.current);

  return (
    <AnimatePresence>
      {justMet && (
        <motion.div
          role="status"
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] } }}
          exit={{ y: -16, opacity: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
          className={[
            "grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 overflow-hidden border border-contrast/15 bg-primary px-4 py-3.5 shadow-hard",
            className,
          ].join(" ")}
        >
          {isMilestone && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0">
              {MILESTONE_RAIN.map(([left, delay]) => (
                <span
                  key={`${left}-${delay}`}
                  className="milestone-drop"
                  style={{ left: `${left}%`, "--delay": `-${delay}ms` } as CSSProperties}
                />
              ))}
            </span>
          )}

          <span
            aria-hidden="true"
            className="row-span-2 flex size-9 items-center justify-center bg-interaction/15 text-interaction"
          >
            <Droplet size={20} fill="currentColor" strokeWidth={1.5} />
          </span>

          <p className="title-shelf text-xl text-contrast">Dia garantido!</p>
          <p className="text-sm text-contrast/70">
            {formatDays(summary.current)} {summary.current === 1 ? "seguido" : "seguidos"}. Continue
            lendo à vontade.
          </p>

          <div className="col-start-2 mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={dismissJustMet}
              className="btn-shelf px-3.5 py-1.5 text-[15px] text-contrast/80 ring-1 ring-inset ring-contrast/20 hover:bg-contrast/10"
            >
              Fechar
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
