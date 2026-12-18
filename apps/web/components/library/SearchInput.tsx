"use client";

import { Search } from "lucide-react";
import { useRef, useState } from "react";
import { toolbarFieldClass as stylePattern } from "@/components/common/fieldStyles";


/*
 * Campo de busca das barras de filtro (estante, Explorar). Sem
 * `onValueChange`, cada letra envia o formulário em volta; com ele, quem
 * usa decide quando buscar (ex.: esperar a pessoa parar de digitar).
 */
export default function SearchInput({
  q,
  iconOnly = false,
  openButton = true,
  onValueChange,
}: {
  q?: string;
  iconOnly?: boolean;
  openButton?: boolean;
  onValueChange?: (value: string) => void;
}) {
  const [searchOpen, setSearchOpen] = useState(Boolean(q) && !iconOnly);
  const searchInputRef = useRef<HTMLInputElement>(null);

  function openSearch() {
    setSearchOpen(true);
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
  }

  return (
    <>
      <input
        ref={searchInputRef}
        type="search"
        name="q"
        aria-label="Buscar por título ou autor"
        defaultValue={q ?? ""}
        placeholder="Buscar por título ou autor..."
        onChange={(e) => (onValueChange ? onValueChange(e.target.value) : e.target.form?.requestSubmit())}
        onBlur={() => setSearchOpen(false)}
        className={`${stylePattern} min-w-0 flex-1 ${searchOpen || !iconOnly ? "block" : "hidden"} ${iconOnly && !searchOpen ? "sm:hidden" : ""}`}
      />
      {!searchOpen && (openButton || iconOnly) && (
        <button
          type="button"
          aria-label="Abrir busca"
          onClick={openSearch}
          className={`${stylePattern} flex aspect-square items-center justify-center p-0 cursor-pointer ${iconOnly ? "" : "sm:hidden"}`}
        >
          <Search size={18} />
        </button>
      )}
    </>
  );
}
