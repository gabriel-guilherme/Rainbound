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
  /* Mostra as opções de texto e página. */
  isEpub: boolean;
};

/* Botão "Configurações" do cabeçalho do leitor e o painel ligado ao useReaderSettings. */
export default function ReaderSettingsWindow({
  isOpen,
  onOpenChange,
  settings,
  canZoom,
  isEpub,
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
        epub={isEpub ? { value: settings.epub, onChange: settings.setEpub } : undefined}
      />
    </HeaderActionWindow>
  );
}
