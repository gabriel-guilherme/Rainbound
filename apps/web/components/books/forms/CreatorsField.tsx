"use client";

import { Plus, X } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { MAX_CREATORS, joinCreators, parseCreators } from "@rainbound/core/books/creators";

type CreatorsFieldProps = {
  id: string;
  /* Valor como no banco ("A; B"); vai inteiro no campo escondido `name`. */
  value: string;
  onChange: (value: string) => void;
  name?: string;
  required?: boolean;
};

/*
 * Autores de uma obra ou série: uma linha por autor e "Adicionar autor".
 * Enter numa linha abre a próxima. As linhas vazias ficam só na tela.
 */
export default function CreatorsField({ id, value, onChange, name = "creator", required }: CreatorsFieldProps) {
  const rows = value.split(";").map((item) => item.trimStart());
  const list = rows.length > 0 ? rows : [""];
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  function update(next: string[]) {
    onChange(next.join(";"));
  }

  function add(after = list.length - 1) {
    if (list.length >= MAX_CREATORS) return;

    const next = [...list];

    next.splice(after + 1, 0, "");
    update(next);
    requestAnimationFrame(() => inputs.current[after + 1]?.focus());
  }

  function remove(index: number) {
    const next = list.filter((_, position) => position !== index);

    update(next.length > 0 ? next : [""]);
    requestAnimationFrame(() => inputs.current[Math.max(0, index - 1)]?.focus());
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.key === "Enter") {
      event.preventDefault();
      add(index);
    } else if (event.key === "Backspace" && list[index] === "" && list.length > 1) {
      event.preventDefault();
      remove(index);
    }
  }

  return (
    <div className="flex flex-col">
      <label htmlFor={`${id}-0`} className={labelClass}>
        {list.length > 1 ? "Autores" : "Autor"}
      </label>

      <input type="hidden" name={name} value={joinCreators(parseCreators(value)) ?? ""} />

      <div className="flex flex-col gap-2">
        {list.map((creator, index) => (
          <div key={index} className="flex gap-2">
            <input
              ref={(element) => {
                inputs.current[index] = element;
              }}
              id={`${id}-${index}`}
              type="text"
              value={creator}
              aria-label={index === 0 ? undefined : `Autor ${index + 1}`}
              required={required && index === 0}
              onChange={(event) => {
                const next = [...list];

                next[index] = event.target.value.replaceAll(";", ",");
                update(next);
              }}
              onKeyDown={(event) => handleKey(event, index)}
              className={`${fieldClass} min-w-0 flex-1`}
            />

            {list.length > 1 && (
              <button
                type="button"
                onClick={() => remove(index)}
                aria-label={`Tirar ${creator.trim() || `o autor ${index + 1}`}`}
                className="flex w-10 shrink-0 cursor-pointer items-center justify-center text-contrast/60 ring-1 ring-inset ring-contrast/15 transition-colors hover:text-danger hover:ring-danger"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
      </div>

      {list.length < MAX_CREATORS && (
        <button
          type="button"
          onClick={() => add()}
          className="mt-2 inline-flex cursor-pointer items-center gap-1.5 self-start text-sm text-contrast/70 transition-colors hover:text-danger"
        >
          <Plus size={15} aria-hidden="true" />
          Adicionar autor
        </button>
      )}
    </div>
  );
}
