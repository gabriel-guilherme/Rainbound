import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import type { FileFormat } from "@rainbound/core/common/enums";
import { getZoomLimits, type EpubDisplay, type StripDisplay } from "@rainbound/core/preferences/readerOptions";
import {
  DEFAULT_READER_PREFERENCES,
  pageLayoutPatch,
  readPageLayout,
  type PageLayout,
  type PageLayoutFormat,
  type ReaderPreferences,
  type ReaderThemeValue,
} from "@rainbound/core/preferences/rules";

import { persistedValue } from "../storage";
import { saveReaderPreferences } from "./queries";

/* Espera antes de gravar na conta (várias mudanças seguidas viram um envio). */
const SAVE_DELAY_MS = 600;

/* Zoom do PDF e do CBZ: fica no aparelho, como no site (depende da tela). */
const zoomStore = persistedValue<Partial<Record<FileFormat, number>>>("rainbound:reader-zoom", (raw) => {
  try {
    const value: unknown = raw ? JSON.parse(raw) : {};

    return value && typeof value === "object" ? (value as Partial<Record<FileFormat, number>>) : {};
  } catch {
    return {};
  }
});

function clamp(value: number, min: number, max: number) {
  return Number.isFinite(value) ? Math.min(Math.max(value, min), max) : 1;
}

/*
 * Configurações do leitor, as mesmas da conta que o site usa (tema, texto do
 * EPUB, páginas, rolagem, rodapé): mudar aqui vale no site e vice-versa. O
 * zoom do PDF e do CBZ fica no aparelho.
 */
export function useReaderSettings(format: FileFormat, account: ReaderPreferences | null, isWebtoon: boolean) {
  const [synced, setSynced] = useState<ReaderPreferences>(() => ({ ...DEFAULT_READER_PREFERENCES, ...account }));
  const zooms = useSyncExternalStore(zoomStore.subscribe, zoomStore.get);
  const pendingRef = useRef<ReaderPreferences | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void zoomStore.load();
  }, []);

  const flush = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;

    const pending = pendingRef.current;

    pendingRef.current = null;
    if (pending) saveReaderPreferences(pending).catch((error) => console.warn("[leitor] preferências:", error));
  }, []);

  /* Saindo do leitor: grava o que ainda esperava. */
  useEffect(() => flush, [flush]);

  const update = useCallback(
    (next: Partial<ReaderPreferences>) => {
      setSynced((current) => {
        const value = { ...current, ...next };

        pendingRef.current = value;
        return value;
      });

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  const limits = getZoomLimits(format);
  const zoom = format === "EPUB" ? synced.epubTextSize : clamp(zooms[format] ?? 1, limits.min, limits.max);

  const setZoom = useCallback(
    (value: number) => {
      const { min, max } = getZoomLimits(format);
      const clamped = clamp(value, min, max);

      if (format === "EPUB") update({ epubTextSize: clamped });
      else zoomStore.set({ ...zoomStore.get(), [format]: clamped });
    },
    [format, update],
  );

  const layoutFormat: PageLayoutFormat = format === "PDF" ? "PDF" : isWebtoon ? "WEBTOON" : "CBZ";

  const epub: EpubDisplay = {
    epubFont: synced.epubFont,
    epubLineHeight: synced.epubLineHeight,
    epubMargins: synced.epubMargins,
    epubAlign: synced.epubAlign,
    epubSpread: synced.epubSpread,
    epubFlow: synced.epubFlow,
  };

  const strip: StripDisplay = { stripWidth: synced.stripWidth, stripGap: synced.stripGap, autoScrollSpeed: synced.autoScrollSpeed };
  const pages: PageLayout = readPageLayout(synced, layoutFormat);

  return {
    theme: synced.theme,
    setTheme: (theme: ReaderThemeValue) => update({ theme }),
    zoom,
    limits,
    setZoom,
    epub,
    setEpub: (next: Partial<EpubDisplay>) => update(next),
    pages,
    setPages: (next: Partial<PageLayout>) => update(pageLayoutPatch(layoutFormat, next)),
    strip,
    setStrip: (next: Partial<StripDisplay>) => update(next),
    showClock: synced.showClock,
    showSession: synced.showSession,
    showStreak: synced.showStreak,
    setFooter: (next: Partial<Pick<ReaderPreferences, "showClock" | "showSession" | "showStreak">>) => update(next),
  };
}

export type ReaderSettings = ReturnType<typeof useReaderSettings>;
