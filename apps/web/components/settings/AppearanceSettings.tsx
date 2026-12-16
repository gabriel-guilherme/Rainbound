"use client";

import { useState, useTransition } from "react";

import { saveAppearance } from "@/app/preferences/actions";
import FormError from "@/components/common/FormError";
import { applyTheme } from "@/lib/preferences/applyTheme";
import type { Appearance } from "@rainbound/core/preferences/rules";

/*
 * Amostras fixas de cada tema (não as variáveis do tema atual): no tema
 * claro, a amostra do escuro continua escura. Mesmas cores de app/styles/theme.css.
 */
const SAMPLES = {
  dark: { bg: "#2d3839", surface: "#27191c", ink: "#e0e4ce", accent: "#d4a09a", muted: "#6c726a" },
  midnight: { bg: "#0f171b", surface: "#22333c", ink: "#e0e4ce", accent: "#d4a09a", muted: "#5d6866" },
  light: { bg: "#e4e6da", surface: "#f4f5ec", ink: "#27191c", accent: "#a4534b", muted: "#a39a9c" },
} as const;

type Sample = (typeof SAMPLES)[keyof typeof SAMPLES];

const OPTIONS: { value: Appearance; label: string; hint: string; halves: [Sample, Sample] }[] = [
  { value: "dark", label: "Escuro", hint: "Noite de chuva.", halves: [SAMPLES.dark, SAMPLES.dark] },
  { value: "midnight", label: "Meia-noite", hint: "Azul-ardósia bem fundo.", halves: [SAMPLES.midnight, SAMPLES.midnight] },
  { value: "light", label: "Claro", hint: "Dia nublado, papel claro.", halves: [SAMPLES.light, SAMPLES.light] },
  { value: "system", label: "Automático", hint: "Segue o tema do aparelho.", halves: [SAMPLES.dark, SAMPLES.light] },
];

function SampleHalf({ sample }: { sample: Sample }) {
  return (
    <span className="flex flex-1 flex-col" style={{ background: sample.bg }}>
      <span className="block h-[18px]" style={{ background: sample.surface }} />
      <span className="flex flex-col gap-1.5 px-2.5 py-3">
        <span className="block h-2 w-[70%]" style={{ background: sample.ink }} />
        <span className="block h-2 w-[45%]" style={{ background: sample.accent }} />
        <span className="mt-1 block h-[5px] w-[85%]" style={{ background: sample.muted }} />
        <span className="block h-[5px] w-[60%]" style={{ background: sample.muted }} />
      </span>
    </span>
  );
}

export default function AppearanceSettings({ initial }: { initial: Appearance }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState(false);
  const [, startTransition] = useTransition();

  function choose(next: Appearance) {
    if (next === value) return;

    const previous = value;

    setValue(next);
    setError(false);
    /* Troca na hora; a action grava na conta e no cookie. */
    applyTheme(next);

    startTransition(async () => {
      try {
        await saveAppearance(next);
      } catch {
        setValue(previous);
        applyTheme(previous);
        setError(true);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4 px-5 py-5 sm:px-6">
      <div role="radiogroup" aria-label="Tema do site" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {OPTIONS.map((option) => {
          const isCurrent = option.value === value;

          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={isCurrent}
              onClick={() => choose(option.value)}
              className={`flex cursor-pointer flex-col gap-2.5 border-2 p-3 text-left transition-colors ${
                isCurrent ? "border-danger bg-secondary" : "border-contrast/15 hover:border-contrast/40"
              }`}
            >
              <span aria-hidden="true" className="flex h-28 overflow-hidden border border-contrast/15">
                <SampleHalf sample={option.halves[0]} />
                <SampleHalf sample={option.halves[1]} />
              </span>
              <span className="flex items-center justify-between gap-2">
                <span className="title-shelf text-xl">{option.label}</span>
                <span
                  aria-hidden="true"
                  className={`block size-[18px] rounded-full border-2 ${
                    isCurrent ? "border-danger bg-danger shadow-[inset_0_0_0_3px_var(--color-secondary)]" : "border-contrast/45"
                  }`}
                />
              </span>
              <span className="text-[13px] text-contrast/70">{option.hint}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <FormError message="Não foi possível salvar o tema. Tente de novo." size="xs" />
      ) : (
        <p className="text-xs text-contrast/70">
          O tema fica na conta e vale em qualquer aparelho. Automático segue o modo claro ou escuro de cada aparelho
          (no escuro, usa o Escuro).
        </p>
      )}
    </div>
  );
}
