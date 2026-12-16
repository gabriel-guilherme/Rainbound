"use client";

import { Droplet } from "lucide-react";
import { useState } from "react";

import StreakWeek from "@/components/reading-streak/StreakWeek";

import PreviewTabs from "./PreviewTabs";
import { SAMPLE_ALMOST, SAMPLE_QUEUE, SAMPLE_TODAY, SAMPLE_WEEK } from "./landingSamples";

const TABS = ["Estante", "Fila", "Sessão", "Sequência", "Quase lá"] as const;

type Tab = (typeof TABS)[number];

const cardClass = "flex flex-col gap-4 bg-primary p-5";

function ShelfSummary() {
  return (
    <div className={`${cardClass} sm:col-span-2`}>
      <span className="title-shelf text-3xl text-contrast">Estante</span>

      <div className="flex h-9">
        <span className="grow-[3] bg-interaction" />
        <span className="grow-[14] bg-secondary" />
        <span className="grow-[9] bg-interaction-contrast" />
        <span className="grow-[2] bg-danger" />
      </div>

      <div className="flex flex-wrap gap-x-7 gap-y-2 text-xs text-contrast/55">
        <span><b className="title-shelf mr-1.5 text-3xl text-contrast">28</b>na estante</span>
        <span><b className="title-shelf mr-1.5 text-3xl text-contrast">3</b>lendo</span>
        <span><b className="title-shelf mr-1.5 text-3xl text-contrast">14</b>lidos</span>
      </div>
    </div>
  );
}

function Queue() {
  return (
    <div className={`${cardClass} sm:col-span-2`}>
      <span className="title-shelf text-3xl text-contrast">Fila</span>

      <div className="grid grid-cols-4 gap-2 sm:max-w-md">
        {SAMPLE_QUEUE.map((book) => (
          <span
            key={book.title}
            className="flex aspect-[7/10] items-end p-1.5 font-display text-xs font-extrabold uppercase leading-none text-contrast"
            style={{ background: book.color }}
          >
            {book.title}
          </span>
        ))}
      </div>

      <p className="text-sm text-contrast/70">Próximo: <b className="text-contrast">Drácula</b></p>
    </div>
  );
}

/* Sessão: o seletor troca entre timer (25 min) e cronômetro; o relógio fica parado. */
function Session() {
  const [mode, setMode] = useState<"timer" | "stopwatch">("timer");

  const modeClass = (active: boolean) =>
    `cursor-pointer px-3 py-1.5 transition-colors ${active ? "bg-interaction text-primary" : "bg-darkest text-contrast hover:text-interaction"}`;

  return (
    <div className={`${cardClass} sm:col-span-2`}>
      <span className="title-shelf text-3xl text-contrast">Sessão</span>
      <span className="title-shelf text-7xl tabular-nums text-contrast">{mode === "timer" ? "25:00" : "00:00"}</span>

      <div className="flex gap-1.5 text-[13px]">
        <button type="button" aria-pressed={mode === "timer"} onClick={() => setMode("timer")} className={modeClass(mode === "timer")}>
          Timer
        </button>
        <button type="button" aria-pressed={mode === "stopwatch"} onClick={() => setMode("stopwatch")} className={modeClass(mode === "stopwatch")}>
          Cronômetro
        </button>
      </div>
    </div>
  );
}

function Streak() {
  return (
    <div className={`${cardClass} sm:col-span-2`}>
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center bg-interaction/15 text-interaction">
          <Droplet size={26} fill="currentColor" strokeWidth={1.5} />
        </span>
        <span className="title-shelf text-5xl text-contrast">
          12 <span className="text-2xl text-contrast/80">dias seguidos</span>
        </span>
      </div>

      <StreakWeek week={SAMPLE_WEEK} today={SAMPLE_TODAY} />
    </div>
  );
}

function AlmostThere() {
  return (
    <div className={`${cardClass} sm:col-span-2`}>
      <span className="title-shelf text-3xl text-contrast">Quase lá</span>

      {SAMPLE_ALMOST.map((book) => (
        <div key={book.title} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <b className="font-semibold text-contrast">{book.title}</b>
            <span className="tabular-nums text-contrast/70">{book.percentage}%</span>
          </div>
          <div className="h-1.5 bg-contrast/10">
            <div className="h-full bg-interaction bar-grow" style={{ width: `${book.percentage}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/*
 * Início de exemplo, interativo: cada aba mostra os widgets dela, como as
 * abas do painel de verdade.
 */
export default function DashboardPreview() {
  const [tab, setTab] = useState<Tab>("Estante");

  return (
    <div className="flex flex-col gap-3.5">
      <PreviewTabs label="Abas do Início" tabs={TABS} current={tab} onChange={setTab} />

      <div role="tabpanel" aria-label={tab} className="grid min-h-[17rem] content-start gap-3.5 sm:grid-cols-2">
        {tab === "Estante" && <ShelfSummary />}
        {tab === "Fila" && <Queue />}
        {tab === "Sessão" && <Session />}
        {tab === "Sequência" && <Streak />}
        {tab === "Quase lá" && <AlmostThere />}
      </div>
    </div>
  );
}
