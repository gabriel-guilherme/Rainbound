"use client";

import { Star } from "lucide-react";
import { useRef, useState } from "react";

import { labelClass } from "@/components/common/fieldStyles";

const RATINGS = [1, 2, 3, 4, 5];

type RatingStarsProps = {
  defaultValue?: number | null;
  /* Recebe o formulário já com a nota nova (para salvar na hora). */
  onChange?: (value: number, form: HTMLFormElement | null) => void;
};

/*
 * Nota de 1 a 5 estrelas, igual no cadastro e na página do livro.
 * Vai no formulário como `rating`; sem nota, o campo vai vazio (null no
 * banco, nunca 0). Tocar na estrela marcada tira a nota.
 */
export default function RatingStars({ defaultValue, onChange }: RatingStarsProps) {
  const [rating, setRating] = useState(defaultValue ?? 0);
  const inputRef = useRef<HTMLInputElement>(null);

  function choose(value: number) {
    const next = rating === value ? 0 : value;

    /* Atualiza o campo antes do render, para quem salva ler o valor novo. */
    if (inputRef.current) inputRef.current.value = next ? String(next) : "";

    setRating(next);
    onChange?.(next, inputRef.current?.form ?? null);
  }

  return (
    <fieldset className="flex flex-col">
      <legend className={labelClass}>Nota</legend>

      <input ref={inputRef} type="hidden" name="rating" value={rating || ""} />

      <div className="flex">
        {RATINGS.map((value) => {
          const isOn = value <= rating;

          return (
            <button
              key={value}
              type="button"
              aria-label={`${value} ${value === 1 ? "estrela" : "estrelas"}`}
              aria-pressed={rating === value}
              onClick={() => choose(value)}
              className={`flex size-10 cursor-pointer items-center justify-center transition-colors ${
                isOn ? "text-danger" : "text-contrast/30 hover:text-contrast/60"
              }`}
            >
              <Star size={22} fill={isOn ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
