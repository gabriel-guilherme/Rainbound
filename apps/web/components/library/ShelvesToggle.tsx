"use client";

import { Library, ShelvingUnit } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveLibraryPreferences } from "@/app/preferences/actions";

/*
 * Liga e desliga a estante separada por prateleiras. A escolha fica salva
 * na conta (como a visualização e a ordem); desligada, a estante mostra
 * todos os livros juntos, com a paginação de sempre.
 */
export default function ShelvesToggle({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(enabled);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !checked;

    setChecked(next);

    startTransition(async () => {
      await saveLibraryPreferences({ shelves: next });
      router.refresh();
    });
  }

  /* Mesmo visual do ViewToggle: claro quando ligado, escuro quando desligado. */
  return (
    <div data-tour="library-shelves-toggle" className="flex h-[38px] border border-contrast/15 bg-darkest p-0.5">
      <button
        type="button"
        aria-pressed={checked}
        title="Separar por prateleiras"
        onClick={toggle}
        disabled={isPending}
        className={`flex cursor-pointer items-center gap-2 px-3 text-sm transition-colors disabled:cursor-wait ${
          checked
            ? "bg-contrast text-primary"
            : "text-contrast/60 hover:text-contrast"
        }`}
      >
        {checked ? (
          <ShelvingUnit size={16} aria-hidden="true" />
        ) : (
          <Library size={16} aria-hidden="true" />
        )}
        <span className="max-sm:sr-only">Prateleiras</span>
      </button>
    </div>
  );
}
