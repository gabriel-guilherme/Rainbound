"use client";

import { Check, Flame, Plus } from "lucide-react";
import { useState } from "react";

import {
  SAMPLE_CATALOG,
  SAMPLE_PODIUM,
  SAMPLE_PODIUM_FOLLOWING,
  SAMPLE_TRENDING,
} from "./landingSamples";
import PreviewTabs from "./PreviewTabs";

const TABS = ["Vitrine", "Catálogo", "Rankings"] as const;

type Tab = (typeof TABS)[number];

const chipClass = (active: boolean) =>
  `cursor-pointer px-3 py-1.5 text-[13px] transition-colors ${
    active ? "bg-contrast text-primary" : "bg-darkest text-contrast/70 hover:text-contrast"
  }`;

function WantToRead({ compact = false }: { compact?: boolean }) {
  const [added, setAdded] = useState(false);

  return (
    <button
      type="button"
      aria-pressed={added}
      onClick={() => setAdded((value) => !value)}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 text-xs transition-colors ${
        compact ? "px-2.5 py-1.5" : "px-3.5 py-2"
      } ${added ? "bg-interaction text-primary" : "bg-darkest text-contrast hover:bg-danger hover:text-primary"}`}
    >
      {added ? <Check size={12} /> : <Plus size={12} />}
      {added ? "Na estante" : "Quero ler"}
    </button>
  );
}

function Showcase() {
  const [featured] = SAMPLE_PODIUM;

  return (
    <>
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-5 bg-primary p-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <span
          className="flex aspect-[7/10] items-end p-2 font-display text-sm font-extrabold uppercase leading-none text-contrast shadow-hard-sm"
          style={{ background: featured.color }}
        >
          {featured.title}
        </span>
        <div className="flex min-w-0 flex-col items-start gap-2">
          <p className="text-xs uppercase tracking-[0.14em] text-interaction">Mais bem avaliada</p>
          <p className="title-shelf text-4xl text-contrast">{featured.title}</p>
          <p className="text-sm text-contrast/70">
            <span className="text-danger">★</span> {featured.rating} · {featured.readers} pessoas leram
          </p>
          <WantToRead />
        </div>
      </div>

      <div className="flex flex-col gap-3 bg-primary p-5">
        <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-contrast/55">
          <Flame size={14} className="text-danger" />
          Em alta
        </p>

        <div className="flex flex-col divide-y divide-contrast/10">
          {SAMPLE_TRENDING.map((work) => (
            <div key={work.title} className="flex items-center gap-3 py-2.5">
              <span className="aspect-[7/10] w-8 shrink-0" style={{ background: work.color }} />
              <span className="min-w-0 flex-1 text-sm leading-snug">
                <b className="font-semibold text-contrast">{work.title}</b>
                <br />
                <span className="text-xs text-contrast/55">{work.note}</span>
              </span>
              <WantToRead compact />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

const KINDS = [
  { id: "tudo", label: "Tudo" },
  { id: "obra", label: "Obras" },
  { id: "serie", label: "Séries" },
] as const;

function Catalog() {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("tudo");
  const [onlyTop, setOnlyTop] = useState(false);

  const works = SAMPLE_CATALOG.filter(
    (work) => (kind === "tudo" || work.kind === kind) && (!onlyTop || work.rating >= 4.5),
  );

  return (
    <div className="flex flex-col gap-4 bg-primary p-5">
      <div className="flex flex-wrap gap-1.5">
        {KINDS.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={kind === option.id}
            onClick={() => setKind(option.id)}
            className={chipClass(kind === option.id)}
          >
            {option.label}
          </button>
        ))}
        <button type="button" aria-pressed={onlyTop} onClick={() => setOnlyTop((value) => !value)} className={chipClass(onlyTop)}>
          ★ 4,5+
        </button>
      </div>

      <ul className="grid min-h-[13rem] grid-cols-3 content-start gap-3 sm:grid-cols-6">
        {works.map((work) => (
          <li key={work.title} className="flex flex-col gap-1.5">
            <span
              className="relative flex aspect-[7/10] items-end p-1.5 font-display text-[11px] font-extrabold uppercase leading-none text-contrast"
              style={{ background: work.color }}
            >
              {work.kind === "serie" && (
                <span className="absolute right-1 top-1 bg-darkest/80 px-1 text-[9px] tracking-wider">Série</span>
              )}
              {work.title}
            </span>
            <span className="text-[11px] text-contrast/70">
              <span className="text-danger">★</span> {work.rating.toLocaleString("pt-BR")}
            </span>
          </li>
        ))}
        {works.length === 0 && <li className="col-span-full text-sm text-contrast/60">Nada com esses filtros.</li>}
      </ul>
    </div>
  );
}

const STEP_HEIGHT = ["h-24", "h-16", "h-11"];
const PODIUM_ORDER = [1, 0, 2];

function Rankings() {
  const [following, setFollowing] = useState(false);
  const podium = following ? SAMPLE_PODIUM_FOLLOWING : SAMPLE_PODIUM;

  return (
    <div className="flex flex-col gap-4 bg-primary p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.14em] text-contrast/55">Mais bem avaliados</p>
        <div className="flex gap-1.5">
          <button type="button" aria-pressed={!following} onClick={() => setFollowing(false)} className={chipClass(!following)}>
            Todo mundo
          </button>
          <button type="button" aria-pressed={following} onClick={() => setFollowing(true)} className={chipClass(following)}>
            Quem você segue
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
        {PODIUM_ORDER.map((place) => {
          const work = podium[place];

          return (
            <div key={work.title} className="flex min-w-0 flex-col items-center gap-2">
              <span
                className="flex aspect-[7/10] w-full max-w-28 items-end p-2 font-display text-sm font-extrabold uppercase leading-none text-contrast shadow-hard-sm"
                style={{ background: work.color }}
              >
                {work.title}
              </span>
              <span className="text-center text-xs text-contrast/70">
                <span className="text-danger">★</span> {work.rating} · {work.readers} leram
              </span>
              <span
                className={`flex w-full items-start justify-center bg-darkest pt-1.5 font-display text-2xl font-extrabold text-contrast ${STEP_HEIGHT[place]}`}
              >
                {place + 1}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/*
 * Explorar de exemplo, interativo: as abas trocam entre a Vitrine (a mais
 * bem avaliada e "Em alta", com "Quero ler"), o Catálogo (com filtros) e
 * os Rankings (pódio de todo mundo ou de quem você segue). Obras e números
 * inventados.
 */
export default function ExplorePreview() {
  const [tab, setTab] = useState<Tab>("Vitrine");

  return (
    <div className="flex flex-col gap-3.5">
      <PreviewTabs label="Explorar" tabs={TABS} current={tab} onChange={setTab} />

      <div role="tabpanel" aria-label={tab} className="flex min-h-[22rem] flex-col gap-3.5">
        {tab === "Vitrine" && <Showcase />}
        {tab === "Catálogo" && <Catalog />}
        {tab === "Rankings" && <Rankings />}
      </div>
    </div>
  );
}
