"use client";

import { Settings } from "lucide-react";

import type { ReaderSettings } from "../hooks/useReaderSettings";
import HeaderActionWindow from "./HeaderActionWindow";
import SettingsPanel from "./SettingsPanel";

type ReaderSettingsWindowProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ReaderSettings;
  canZoom: boolean;
  /* Opções do formato: texto e página (EPUB) ou página (quadrinhos em CBZ). */
  kind: "epub" | "comic" | null;
};

/* Botão "Configurações" do cabeçalho do leitor e o painel ligado ao useReaderSettings. */
export default function ReaderSettingsWindow({
  isOpen,
  onOpenChange,
  settings,
  canZoom,
  kind,
}: ReaderSettingsWindowProps) {
  return (
    <HeaderActionWindow
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      tour="reader-settings"
      label="Configurações"
      icon={<Settings size={18} strokeWidth={2} />}
      buttonClassName="cursor-pointer"
      mobilePlacement="sheet"
      panelClassName="sm:w-80"
    >
      <SettingsPanel
        canZoom={canZoom}
        zoom={settings.zoom}
        limits={settings.limits}
        onZoomIn={settings.zoomIn}
        onZoomOut={settings.zoomOut}
        onResetZoom={settings.resetZoom}
        theme={settings.theme}
        onThemeChange={settings.setTheme}
        showClock={settings.showClock}
        onShowClockChange={settings.setShowClock}
        showSession={settings.showSession}
        onShowSessionChange={settings.setShowSession}
        showStreak={settings.showStreak}
        onShowStreakChange={settings.setShowStreak}
        epub={kind === "epub" ? { value: settings.epub, onChange: settings.setEpub } : undefined}
        comic={kind === "comic" ? { value: settings.comic, onChange: settings.setComic } : undefined}
      />
    </HeaderActionWindow>
  );
}
