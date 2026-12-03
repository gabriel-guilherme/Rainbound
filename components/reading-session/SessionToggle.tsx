"use client";

import { useState } from "react";
import { ChevronDown, Timer } from "lucide-react";

import SessionPanel from "./SessionPanel";
import { formatDuration, getElapsedMs, getRemainingMs } from "./sessionTime";
import { useReadingSession } from "./useReadingSession";

/*
 * Atalho para a sessão de leitura fora do leitor: livro sem arquivo
 * (página e janela rápida) e cartão da sequência. Abre o SessionPanel
 * logo abaixo, no lugar; é a mesma sessão do leitor e do widget, então o
 * tempo conta para a sequência mesmo sem o widget "Sessão" no Início.
 * Com a sessão em andamento, o botão mostra o tempo.
 */
export default function SessionToggle({
  hint,
  inRow = false,
  className = "",
  buttonClassName = "btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary",
}: {
  /* Texto acima do botão (ex.: por que ligar o cronômetro). */
  hint?: string;
  /* Numa fileira de botões (flex-wrap): sem caixa própria, o painel abre numa linha inteira embaixo. */
  inRow?: boolean;
  className?: string;
  buttonClassName?: string;
}) {
  const { state, now, isActive } = useReadingSession();
  const [isOpen, setIsOpen] = useState(false);

  const timeMs =
    now === null || !isActive
      ? null
      : state.mode === "timer"
        ? getRemainingMs(state, now)
        : getElapsedMs(state, now);

  const label =
    timeMs === null
      ? "Cronometrar leitura"
      : `${state.mode === "timer" ? "Timer" : "Cronômetro"}: ${formatDuration(timeMs)}${state.running ? "" : " (pausado)"}`;

  return (
    <div className={inRow ? "contents" : `flex flex-col gap-3 ${className}`}>
      {hint && <p className="text-sm text-contrast/60">{hint}</p>}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        className={`${buttonClassName} self-start tabular-nums`}
      >
        <Timer size={18} aria-hidden="true" className={timeMs !== null ? "text-danger" : undefined} />
        {label}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div role="region" aria-label="Sessão de leitura" className="w-full border border-contrast/10 bg-darkest/40 p-3.5">
          <SessionPanel />
        </div>
      )}
    </div>
  );
}
