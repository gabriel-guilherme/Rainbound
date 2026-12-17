"use client";

import { Timer } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useReadingSession } from "./useReadingSession";

type SessionFinishedNoticeProps = {
  /* Posição (ex.: fixo no topo do leitor, ou dentro do widget). */
  className?: string;
};

const EXTRA_MINUTES = 5;

/*
 * Aviso de fim do timer: só na tela, sem som. Fica até a pessoa fechar
 * ou pedir mais alguns minutos. Entra descendo e sai subindo, como o
 * "Dia garantido!" (StreakNotice), que aparece no mesmo lugar.
 */
export default function SessionFinishedNotice({ className = "" }: SessionFinishedNoticeProps) {
  const { state, extend, dismissFinished } = useReadingSession();

  return (
    <AnimatePresence>
      {state.finishedAt !== null && (
        <motion.div
          role="status"
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] } }}
          exit={{ y: -16, opacity: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
          className={[
            "grid grid-cols-[2.25rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1 border border-contrast/15 bg-primary px-4 py-3.5 shadow-hard",
            className,
          ].join(" ")}
        >
          <span
            aria-hidden="true"
            className="row-span-2 flex size-9 items-center justify-center bg-danger/15 text-danger"
          >
            <Timer size={20} />
          </span>

          <p className="title-shelf text-xl text-contrast">Tempo de leitura encerrado</p>
          <p className="text-sm text-contrast/70">Que tal uma pausa?</p>

          <div className="col-start-2 mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => extend(EXTRA_MINUTES)}
              className="btn-shelf bg-contrast px-3.5 py-1.5 text-[15px] text-primary hover:bg-danger"
            >
              Mais {EXTRA_MINUTES} min
            </button>
            <button
              type="button"
              onClick={dismissFinished}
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
