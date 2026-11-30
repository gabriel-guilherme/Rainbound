"use client";

import { labelClass } from "@/components/common/fieldStyles";

type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  dot?: string;
};

type ChoiceChipsProps<T extends string> = {
  legend: string;
  name: string;
  options: ChoiceOption<T>[];
  /* Controlado (cadastro) ou com valor inicial (página do livro). */
  value?: T;
  defaultValue?: T;
  onChange?: (value: T, form: HTMLFormElement | null) => void;
};

/*
 * Escolha única em botões (tipo, status), igual no cadastro e na página
 * do livro. São radios de verdade: entram no FormData pelo `name`.
 */
export default function ChoiceChips<T extends string>({
  legend,
  name,
  options,
  value,
  defaultValue,
  onChange,
}: ChoiceChipsProps<T>) {
  return (
    <fieldset className="flex flex-col">
      <legend className={labelClass}>{legend}</legend>

      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="inline-flex h-10 cursor-pointer items-center gap-2 px-4 text-sm font-normal text-contrast/80 ring-1 ring-inset ring-contrast/20 transition-colors hover:text-contrast hover:ring-contrast/40 has-checked:bg-contrast has-checked:text-primary has-checked:ring-contrast has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-interaction"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              {...(value === undefined
                ? { defaultChecked: defaultValue === option.value }
                : { checked: value === option.value })}
              onChange={(event) => onChange?.(option.value, event.currentTarget.form)}
              className="sr-only"
            />

            {option.dot && <span aria-hidden="true" className={`size-2 ${option.dot}`} />}

            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
