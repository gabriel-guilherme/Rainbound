import type { InputHTMLAttributes } from "react";

type BigNumberInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "style"> & {
  value: string;
};

/*
 * Número como parte de uma frase ("Tenho do volume 1 ao 10"): só a
 * largura do número, na fonte dos títulos, sublinhado.
 */
export default function BigNumberInput({ value, placeholder, className = "", ...props }: BigNumberInputProps) {
  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      value={value}
      placeholder={placeholder}
      style={{ width: `${Math.max((value || placeholder || "").length, 1) + 1}ch` }}
      className={`h-14 min-w-14 border-0 border-b-[3px] border-contrast/35 bg-transparent px-0 text-center font-display text-5xl font-extrabold leading-none text-contrast outline-none transition-colors placeholder:text-contrast/30 hover:border-contrast/60 focus:border-interaction [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${className}`}
    />
  );
}
