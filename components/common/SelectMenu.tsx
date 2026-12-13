"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

import { DROPDOWN_MOTION } from "./dropdownMotion";

export type SelectOption<T extends string> = { value: T; label: ReactNode; text?: string };

type SelectMenuProps<T extends string> = {
  options: readonly SelectOption<T>[];
  /* Controlado (`value` + `onChange`) ou solto (`defaultValue`, com `name` para ir no formulário). */
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  name?: string;
  /* `id` liga a um <label htmlFor>; sem rótulo visível, `ariaLabel`. */
  id?: string;
  ariaLabel?: string;
  title?: string;
  /* Classes do botão (o campo); a seta vem junto. */
  className?: string;
  iconSize?: number;
  /* Contêiner: padrão do tamanho do conteúdo; "flex w-full" ocupa a linha. */
  wrapperClassName?: string;
};

/* Texto de busca ao digitar uma letra: `text` ou o rótulo, se for texto. */
function optionText<T extends string>(option: SelectOption<T>) {
  return (option.text ?? (typeof option.label === "string" ? option.label : option.value)).toLowerCase();
}

/*
 * Lista de escolha do app no lugar do <select> nativo: o botão mostra a
 * escolhida e abre a lista no estilo do menu de ordem da estante (fundo
 * claro, sombra dura, ✓ na marcada). Teclado como num select: setas,
 * Home/End, Enter ou Espaço escolhe, Esc e Tab fecham, letra pula para a
 * opção que começa com ela. Foco fica no botão (aria-activedescendant).
 */
export default function SelectMenu<T extends string>({
  options,
  value,
  defaultValue,
  onChange,
  name,
  id,
  ariaLabel,
  title,
  className = "",
  iconSize = 16,
  wrapperClassName = "inline-flex max-w-full",
}: SelectMenuProps<T>) {
  const [inner, setInner] = useState<T | undefined>(defaultValue ?? options[0]?.value);
  const selected = value ?? inner;
  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === selected),
    0,
  );

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(selectedIndex);

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const autoId = useId();
  const buttonId = id ?? `${autoId}-button`;
  const listId = `${autoId}-list`;
  const optionId = (index: number) => `${autoId}-option-${index}`;

  useEffect(() => {
    if (!open) return;

    function handlePointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointer);

    return () => document.removeEventListener("pointerdown", handlePointer);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function openList() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];

    setOpen(false);

    if (!option || option.value === selected) return;

    setInner(option.value);
    onChange?.(option.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;

    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        openList();
      }

      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((index) => Math.min(index + 1, last));
        return;
      case "ArrowUp":
        event.preventDefault();
        setActive((index) => Math.max(index - 1, 0));
        return;
      case "Home":
        event.preventDefault();
        setActive(0);
        return;
      case "End":
        event.preventDefault();
        setActive(last);
        return;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        event.preventDefault();
        setOpen(false);
        return;
      case "Tab":
        setOpen(false);
        return;
    }

    if (event.key.length === 1) {
      const letter = event.key.toLowerCase();
      const order = [...options.keys()].map((offset) => (active + 1 + offset) % options.length);
      const match = order.find((index) => optionText(options[index]).startsWith(letter));

      if (match !== undefined) setActive(match);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${wrapperClassName}`}>
      {name && <input type="hidden" name={name} value={selected ?? ""} />}

      <button
        type="button"
        id={buttonId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(active) : undefined}
        aria-label={ariaLabel}
        title={title}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={handleKeyDown}
        className={`flex cursor-pointer items-center justify-between gap-2 text-left ${className}`}
      >
        <span className="min-w-0 truncate">{options[selectedIndex]?.label}</span>
        <ChevronDown
          size={iconSize}
          aria-hidden="true"
          className={`shrink-0 opacity-70 transition-[rotate] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            {...DROPDOWN_MOTION}
            ref={listRef}
            id={listId}
            role="listbox"
            aria-labelledby={buttonId}
            className="scrollbar-thin-inverse absolute left-0 top-full z-50 mt-2 flex max-h-72 min-w-full flex-col overflow-y-auto bg-contrast py-1 text-sm normal-case tracking-normal text-primary shadow-hard"
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;

              return (
                <li
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={isSelected}
                  onPointerEnter={() => setActive(index)}
                  onClick={() => choose(index)}
                  className={`flex cursor-pointer items-center justify-between gap-3 whitespace-nowrap px-4 py-2 ${
                    index === active ? "bg-interaction/40" : ""
                  } ${isSelected ? "font-semibold" : ""}`}
                >
                  {option.label}
                  {isSelected && <Check size={14} aria-hidden="true" className="shrink-0" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
