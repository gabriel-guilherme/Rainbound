"use client";

import { MonitorDown, Share } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { getInstallMode, promptInstall, subscribeInstall } from "@/lib/offline/install";

/*
 * "Instalar app" no menu da conta. Chrome/Edge: abre a confirmação do
 * navegador. iPhone/iPad: mostra ali mesmo o caminho pelo Safari. Some
 * quando já está instalado ou o navegador não oferece.
 */
export default function InstallAppMenuItem({ className }: { className: string }) {
  const mode = useSyncExternalStore(subscribeInstall, getInstallMode, () => null);
  const [showIosSteps, setShowIosSteps] = useState(false);

  if (mode === null) return null;

  return (
    <>
      <button
        type="button"
        role="menuitem"
        aria-expanded={mode === "ios" ? showIosSteps : undefined}
        onClick={() => (mode === "prompt" ? void promptInstall() : setShowIosSteps((open) => !open))}
        className={className}
      >
        <MonitorDown size={16} aria-hidden="true" />
        Instalar app
      </button>

      {mode === "ios" && showIosSteps && (
        <p className="px-3 pb-2.5 text-xs leading-relaxed text-contrast/70">
          No Safari, toque em <Share size={12} aria-label="Compartilhar" className="inline align-[-1px]" />{" "}
          Compartilhar e depois em &quot;Adicionar à Tela de Início&quot;. Instalado, os livros
          baixados ficam guardados no aparelho.
        </p>
      )}
    </>
  );
}
