"use client";

import { Settings } from "lucide-react";

import type { ReaderSettings } from "../hooks/useReaderSettings";
import type { StripDisplay } from "../readerTypes";
import HeaderActionWindow from "./HeaderActionWindow";
import SettingsPanel from "./SettingsPanel";

type ReaderSettingsWindowProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ReaderSettings;
  canZoom: boolean;
  /* Opções do formato: texto e página (EPUB) ou layout das páginas (PDF e quadrinhos em CBZ). */
  kind: "epub" | "pages" | null;
  stripParts: readonly (keyof StripDisplay)[] | null;
};

export default function ReaderSettingsWindow({
  isOpen,
  onOpenChange,
  settings,
  canZoom,
  kind,
  stripParts,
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
        pages={kind === "pages" ? { value: settings.pages, onChange: settings.setPages } : undefined}
        strip={stripParts ? { value: settings.strip, onChange: settings.setStrip, parts: stripParts } : undefined}
      />
    </HeaderActionWindow>
  );
}
