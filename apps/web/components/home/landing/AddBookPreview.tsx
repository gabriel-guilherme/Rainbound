"use client";

import { FileText, Search } from "lucide-react";
import { useState } from "react";

import { SAMPLE_SEARCH } from "./landingSamples";

type SampleType = keyof typeof SAMPLE_SEARCH;

const TYPES = Object.keys(SAMPLE_SEARCH) as SampleType[];

/*
 * Cadastro de exemplo: o tipo escolhe o catálogo da busca (Open Library,
 * Metron ou AniList), os resultados trazem capa, autor e páginas, e o
 * arquivo (PDF ou CBZ) dá a capa pela primeira página.
 */
export default function AddBookPreview() {
  const [type, setType] = useState<SampleType>("Livro");
  const sample = SAMPLE_SEARCH[type];
  const isComic = sample.file.endsWith(".cbz");

  return (
    <div className="grid items-start gap-3.5 sm:grid-cols-[minmax(0,7fr)_minmax(0,4fr)]">
      <div className="flex flex-col gap-4 bg-primary p-5">
        <div role="group" aria-label="Tipo" className="flex gap-1.5 text-[13px]">
          {TYPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={type === option}
              onClick={() => setType(option)}
              className={`cursor-pointer px-3 py-1.5 transition-colors ${
                type === option ? "bg-contrast text-primary" : "bg-darkest text-contrast/70 hover:text-contrast"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="flex h-11 items-center gap-2.5 border border-contrast/20 bg-darkest px-3 text-sm text-contrast">
          <Search size={16} className="text-contrast/55" />
          <span className="min-w-0 flex-1 truncate">{sample.query}</span>
          <span className="shrink-0 text-[11px] uppercase tracking-widest text-contrast/45">{sample.source}</span>
        </div>

        <div className="flex flex-col divide-y divide-contrast/10">
          {sample.results.map((result, index) => (
            <div
              key={result.title + result.detail}
              className={`flex items-center gap-3 py-2.5 ${index === 0 ? "-mx-2 bg-contrast/5 px-2" : ""}`}
            >
              <span className="aspect-[7/10] w-9 shrink-0 shadow-hard-sm" style={{ background: result.color }} />
              <span className="min-w-0 flex-1 text-sm leading-snug">
                <b className="font-semibold text-contrast">{result.title}</b>
                <br />
                <span className="text-xs text-contrast/55">{result.detail}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 bg-primary p-5">
        <p className="text-xs uppercase tracking-[0.14em] text-contrast/55">Capa do arquivo</p>

        {isComic ? (
          <span className="relative mx-auto flex aspect-[7/10] w-28 flex-col justify-end overflow-hidden bg-[#1f2b33] p-2.5 text-[#f2ead6] shadow-hard-sm">
            <span className="absolute inset-x-0 top-0 h-2/3 bg-[radial-gradient(circle_at_60%_40%,#c9553f_0,#7a2f2a_45%,transparent_70%)]" />
            <span className="relative font-display text-xl font-extrabold uppercase leading-none">{sample.cover.title}</span>
            <span className="relative mt-1 text-[9px] uppercase tracking-widest opacity-80">{sample.cover.creator}</span>
          </span>
        ) : (
          <span className="relative mx-auto flex aspect-[7/10] w-28 flex-col justify-between bg-[#e9e2cf] p-3 text-[#27191c] shadow-hard-sm">
            <span className="font-reading text-[10px] uppercase tracking-widest">{sample.cover.creator}</span>
            <span className="font-reading text-lg italic leading-tight">{sample.cover.title}</span>
            <span className="h-px bg-[#27191c]/30" />
          </span>
        )}

        <span className="flex items-center gap-2 bg-darkest px-3 py-2 text-xs text-contrast/80">
          <FileText size={14} className="shrink-0 text-interaction" />
          <span className="truncate">{sample.file}</span>
        </span>

        <p className="text-center text-xs text-contrast/55">Sem capa? A primeira página vira a capa.</p>
      </div>
    </div>
  );
}
