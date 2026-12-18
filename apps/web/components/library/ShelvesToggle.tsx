"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import SettingSwitch from "@/components/common/SettingSwitch";
import SwitchTile from "@/components/library/SwitchTile";
import { saveLibraryPreferences } from "@/app/preferences/actions";

/*
 * "Agrupar por prateleira" (só na aba Todas): ligado, a estante mostra as
 * prateleiras que a pessoa criou; desligado, todos os livros juntos, com a
 * paginação. A escolha fica salva na conta. `variant`: "bar" na barra de
 * filtros (computador), "sheet" um bloco na gaveta de filtros (celular).
 */
export default function ShelvesToggle({ enabled, variant }: { enabled: boolean; variant: "bar" | "sheet" }) {
  const router = useRouter();
  const [checked, setChecked] = useState(enabled);
  const [isPending, startTransition] = useTransition();

  function toggle(next: boolean) {
    setChecked(next);

    startTransition(async () => {
      await saveLibraryPreferences({ shelves: next });
      router.refresh();
    });
  }

  if (variant === "sheet") {
    return <SwitchTile label="Agrupar por prateleira" checked={checked} onChange={toggle} busy={isPending} />;
  }

  return (
    <div data-tour="library-shelves-toggle" aria-busy={isPending} className="border border-contrast/15 px-3">
      <SettingSwitch label="Agrupar por prateleira" checked={checked} onChange={toggle} />
    </div>
  );
}
