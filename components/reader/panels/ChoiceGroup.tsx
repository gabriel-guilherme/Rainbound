"use client";

import type { CSSProperties, ReactNode } from "react";

export type Choice<T extends string> = {
  value: T;
  /* Nome da escolha: leitor de tela e dica ao passar o mouse. */
  label: string;
  /* O que aparece no botão (ícone ou amostra). */
  content: ReactNode;
  style?: CSSProperties;
};

type ChoiceGroupProps<T extends string> = {
  label: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  /* Falso quando o título da seção já diz o mesmo (ex.: Tema). */
  showLabel?: boolean;
};

/*
 * Uma opção do painel de Configurações do leitor: botões lado a lado com
 * ícone ou amostra, com o rótulo em cima. Cada botão diz o nome da
 * escolha no `title` (ao passar o mouse) e para o leitor de tela.
 */
export default function ChoiceGroup<T extends string>({
  label,
  choices,
  value,
  onChange,
  disabled = false,
  showLabel = true,
}: ChoiceGroupProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={["flex min-w-0 flex-col gap-1", disabled ? "opacity-40" : ""].join(" ")}
    >
      {showLabel && (
        <span aria-hidden="true" className="text-[11px] text-contrast/70">
          {label}
        </span>
      )}

      <div
        className="grid gap-0.5 border border-contrast/15 p-0.5"
        style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0, 1fr))` }}
      >
        {choices.map((choice) => {
          const isCurrent = choice.value === value;

          return (
            <button
              key={choice.value}
              type="button"
              role="radio"
              aria-label={choice.label}
              aria-checked={isCurrent}
              title={choice.label}
              disabled={disabled}
              onClick={() => onChange(choice.value)}
              style={choice.style}
              className={[
                "flex h-9 cursor-pointer items-center justify-center transition-colors disabled:cursor-not-allowed sm:h-8",
                isCurrent
                  ? "bg-contrast text-primary"
                  : "text-contrast/70 hover:bg-contrast/10 hover:text-contrast",
              ].join(" ")}
            >
              {choice.content}
            </button>
          );
        })}
      </div>
    </div>
  );
}
