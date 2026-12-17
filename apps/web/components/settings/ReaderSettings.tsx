"use client";

import { Clock, Droplet, Minus, Plus, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { saveReaderPreferences } from "@/app/preferences/actions";
import SettingSwitch from "@/components/common/SettingSwitch";
import { EPUB_PAGE_GROUPS, EPUB_TEXT_GROUPS, type EpubOptionGroup } from "@/components/reader/epubOptions";
import { READER_THEMES } from "@/components/reader/hooks/useReaderSettings";
import { isPageGroupDisabled, PAGE_GROUPS, type PageOptionGroup } from "@/components/reader/pageOptions";
import { STRIP_GROUPS, type StripOptionGroup } from "@/components/reader/stripOptions";
import {
  clampEpubTextSize,
  EPUB_TEXT_SIZE,
  pageLayoutPatch,
  readPageLayout,
  type PageLayoutFormat,
  type ReaderPreferences,
} from "@rainbound/core/preferences/rules";

const PAGE_LAYOUT_SECTIONS: { format: PageLayoutFormat; hint: string }[] = [
  { format: "PDF", hint: "Só nos PDFs." },
  { format: "CBZ", hint: "Só nos quadrinhos e mangás em CBZ." },
];

import SegmentedControl from "./SegmentedControl";
import SettingsRow from "./SettingsRow";

const SAVE_DELAY_MS = 600;

const stepButtonClass =
  "flex size-9 cursor-pointer items-center justify-center border border-contrast/15 bg-darkest text-contrast transition-colors hover:bg-contrast/10 disabled:cursor-not-allowed disabled:opacity-40";

/*
 * As mesmas preferências do painel do leitor (tema, tamanho do texto, fonte,
 * entrelinha, margens e paginação do EPUB, ajuste, páginas, leitura e
 * sentido do PDF e dos quadrinhos em CBZ, itens do rodapé), gravadas na conta com
 * saveReaderPreferences.
 */
export default function ReaderSettings({ initial }: { initial: ReaderPreferences }) {
  const [value, setValue] = useState(initial);
  const pendingRef = useRef<ReaderPreferences | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Ao sair da página, grava o que ainda estava esperando. */
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (pendingRef.current) saveReaderPreferences(pendingRef.current).catch(console.error);
    },
    [],
  );

  function update(next: Partial<ReaderPreferences>) {
    const merged = { ...value, ...next };

    setValue(merged);
    pendingRef.current = merged;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const pending = pendingRef.current;
      pendingRef.current = null;
      if (pending) saveReaderPreferences(pending).catch(console.error);
    }, SAVE_DELAY_MS);
  }

  const textPercent = Math.round(value.epubTextSize * 100);
  
  function renderPageRow(format: PageLayoutFormat, hint: string, group: PageOptionGroup) {
    const layout = readPageLayout(value, format);

    if (isPageGroupDisabled(group.key, layout)) return null;

    return (
      <SettingsRow key={`${format}:${group.key}`} label={group.label} hint={hint}>
        <SegmentedControl
          label={`${group.label} (${format})`}
          options={group.options}
          value={layout[group.key]}
          onChange={(option: string) => update(pageLayoutPatch(format, { [group.key]: option }))}
        />
      </SettingsRow>
    );
  }

  function renderStripRow(group: StripOptionGroup) {
    return (
      <SettingsRow
        key={group.key}
        label={group.label}
        hint={
          group.key === "autoScrollSpeed"
            ? "Na rolagem: webtoons, CBZ, PDF e EPUB."
            : "Na rolagem: webtoons, CBZ e PDF."
        }
      >
        <SegmentedControl
          label={group.label}
          options={group.options}
          value={value[group.key]}
          onChange={(option: string) => update({ [group.key]: option })}
        />
      </SettingsRow>
    );
  }

  function renderEpubRow(group: EpubOptionGroup) {
    if (group.key === "epubSpread" && value.epubFlow === "scrolled") return null;

    return (
      <SettingsRow key={group.key} label={group.label} hint="Só nos livros EPUB.">
        <SegmentedControl
          label={group.label}
          options={group.options}
          value={value[group.key]}
          onChange={(option: string) => update({ [group.key]: option })}
        />
      </SettingsRow>
    );
  }

  return (
    <>
      <SettingsRow label="Tema" hint="Cores da página enquanto você lê.">
        <SegmentedControl
          label="Tema do leitor"
          options={READER_THEMES}
          value={value.theme}
          onChange={(theme) => update({ theme })}
        />
      </SettingsRow>

      <SettingsRow label="Tamanho do texto" hint="Só nos livros EPUB. No PDF e no CBZ, o zoom fica em cada aparelho.">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ epubTextSize: clampEpubTextSize(value.epubTextSize - EPUB_TEXT_SIZE.step) })}
            disabled={value.epubTextSize <= EPUB_TEXT_SIZE.min}
            aria-label="Diminuir o texto"
            className={stepButtonClass}
          >
            <Minus size={16} />
          </button>
          <span aria-live="polite" className="min-w-14 text-center text-sm tabular-nums">
            {textPercent}%
          </span>
          <button
            type="button"
            onClick={() => update({ epubTextSize: clampEpubTextSize(value.epubTextSize + EPUB_TEXT_SIZE.step) })}
            disabled={value.epubTextSize >= EPUB_TEXT_SIZE.max}
            aria-label="Aumentar o texto"
            className={stepButtonClass}
          >
            <Plus size={16} />
          </button>
        </div>
      </SettingsRow>

      {EPUB_TEXT_GROUPS.map(renderEpubRow)}
      {EPUB_PAGE_GROUPS.map(renderEpubRow)}
      {PAGE_LAYOUT_SECTIONS.map(({ format, hint }) =>
        PAGE_GROUPS.map((group) => renderPageRow(format, hint, group)),
      )}

      {/* Webtoon: só a leitura é dele (ajuste, páginas e sentido vêm do CBZ). */}
      {PAGE_GROUPS.filter((group) => group.key === "flow").map((group) =>
        renderPageRow("WEBTOON", "Só nos webtoons.", group),
      )}
      {STRIP_GROUPS.map(renderStripRow)}

      <fieldset className="px-5 py-4 sm:px-6">
        <legend className="sr-only">Mostrar no rodapé do leitor</legend>
        <p aria-hidden="true" className="pb-1 text-contrast">
          Mostrar no rodapé do leitor
        </p>

        <SettingSwitch
          label="Relógio"
          icon={<Clock size={16} />}
          checked={value.showClock}
          onChange={(showClock) => update({ showClock })}
        />
        <SettingSwitch
          label="Cronômetro e timer"
          icon={<Timer size={16} />}
          checked={value.showSession}
          onChange={(showSession) => update({ showSession })}
        />
        <SettingSwitch
          label="Sequência"
          icon={<Droplet size={16} />}
          checked={value.showStreak}
          onChange={(showStreak) => update({ showStreak })}
        />
      </fieldset>
    </>
  );
}
