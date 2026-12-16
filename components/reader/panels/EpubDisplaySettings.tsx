"use client";

import { AlignJustify, AlignLeft, BookText, Columns2, RectangleVertical, ScrollText } from "lucide-react";

import type { EpubFont, EpubLineHeight, EpubMargins } from "@/lib/preferences/rules";

import { FONT_STACKS } from "../engines/epub/epubTheme";
import { EPUB_PAGE_GROUPS, EPUB_TEXT_GROUPS } from "../epubOptions";
import type { EpubDisplay } from "../readerTypes";
import ChoiceGroup, { type Choice } from "./ChoiceGroup";

type EpubDisplaySettingsProps = {
  /* Seção do painel: texto (fonte, entrelinha, alinhamento) ou página (margens, leitura). */
  part: "text" | "page";
  value: EpubDisplay;
  onChange: (next: Partial<EpubDisplay>) => void;
};

/* "Páginas na tela" e "Páginas/Rolagem" viram uma escolha só no painel. */
type ReadingMode = "single" | "auto" | "scrolled";

const ICON_SIZE = 18;

/* Nome de uma opção, o mesmo de Configurações → Leitor (epubOptions). */
function optionLabel(key: keyof EpubDisplay, value: string) {
  const group = [...EPUB_TEXT_GROUPS, ...EPUB_PAGE_GROUPS].find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

function groupLabel(key: keyof EpubDisplay) {
  return [...EPUB_TEXT_GROUPS, ...EPUB_PAGE_GROUPS].find((item) => item.key === key)?.label ?? key;
}

/* Três linhas mais juntas ou mais separadas. */
function LineHeightIcon({ gap }: { gap: number }) {
  return (
    <svg aria-hidden="true" width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d={`M4 ${12 - gap}h16M4 12h16M4 ${12 + gap}h16`} />
    </svg>
  );
}

/* Página com o texto mais perto ou mais longe da borda. */
function MarginIcon({ inset }: { inset: number }) {
  return (
    <svg aria-hidden="true" width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="3" y="3" width="18" height="18" />
      <path d={`M${3 + inset} 8H${21 - inset}M${3 + inset} 12H${21 - inset}M${3 + inset} 16H${21 - inset}`} />
    </svg>
  );
}

const FONT_CHOICES: Choice<EpubFont>[] = [
  { value: "serif", label: optionLabel("epubFont", "serif"), content: "Aa", style: { fontFamily: FONT_STACKS.serif, fontSize: 16 } },
  { value: "sans", label: optionLabel("epubFont", "sans"), content: "Aa", style: { fontFamily: FONT_STACKS.sans, fontSize: 15 } },
  { value: "original", label: optionLabel("epubFont", "original"), content: <BookText size={ICON_SIZE} aria-hidden="true" /> },
];

const LINE_HEIGHT_CHOICES: Choice<EpubLineHeight>[] = [
  { value: "compact", label: `Entrelinha ${optionLabel("epubLineHeight", "compact").toLowerCase()}`, content: <LineHeightIcon gap={4} /> },
  { value: "normal", label: `Entrelinha ${optionLabel("epubLineHeight", "normal").toLowerCase()}`, content: <LineHeightIcon gap={6} /> },
  { value: "relaxed", label: `Entrelinha ${optionLabel("epubLineHeight", "relaxed").toLowerCase()}`, content: <LineHeightIcon gap={8} /> },
];

const MARGIN_CHOICES: Choice<EpubMargins>[] = [
  { value: "narrow", label: `Margens ${optionLabel("epubMargins", "narrow").toLowerCase()}`, content: <MarginIcon inset={3} /> },
  { value: "normal", label: `Margens ${optionLabel("epubMargins", "normal").toLowerCase()}`, content: <MarginIcon inset={5} /> },
  { value: "wide", label: `Margens ${optionLabel("epubMargins", "wide").toLowerCase()}`, content: <MarginIcon inset={7} /> },
];

const ALIGN_CHOICES: Choice<EpubDisplay["epubAlign"]>[] = [
  { value: "justify", label: optionLabel("epubAlign", "justify"), content: <AlignJustify size={ICON_SIZE} aria-hidden="true" /> },
  { value: "left", label: optionLabel("epubAlign", "left"), content: <AlignLeft size={ICON_SIZE} aria-hidden="true" /> },
];

const READING_CHOICES: Choice<ReadingMode>[] = [
  { value: "single", label: "Uma página", content: <RectangleVertical size={ICON_SIZE} aria-hidden="true" /> },
  { value: "auto", label: "Duas páginas (se couber)", content: <Columns2 size={ICON_SIZE} aria-hidden="true" /> },
  { value: "scrolled", label: "Rolagem", content: <ScrollText size={ICON_SIZE} aria-hidden="true" /> },
];

/*
 * Opções do EPUB no painel de Configurações do leitor, em ícones: na
 * seção Texto, fonte, entrelinha e alinhamento; na Página, margens e
 * leitura (uma página, duas ou rolagem). Cada uma é uma célula da grade
 * da seção no SettingsPanel. Segue a conta (useReaderSettings).
 */
export default function EpubDisplaySettings({ part, value, onChange }: EpubDisplaySettingsProps) {
  const reading: ReadingMode = value.epubFlow === "scrolled" ? "scrolled" : value.epubSpread;

  function changeReading(mode: ReadingMode) {
    onChange(
      mode === "scrolled"
        ? { epubFlow: "scrolled" }
        : { epubFlow: "paginated", epubSpread: mode },
    );
  }

  if (part === "page") {
    return (
      <>
        <ChoiceGroup
          label={groupLabel("epubMargins")}
          choices={MARGIN_CHOICES}
          value={value.epubMargins}
          onChange={(epubMargins) => onChange({ epubMargins })}
        />
        <ChoiceGroup
          label={groupLabel("epubFlow")}
          choices={READING_CHOICES}
          value={reading}
          onChange={changeReading}
        />
      </>
    );
  }

  return (
    <>
      <ChoiceGroup
        label={groupLabel("epubFont")}
        choices={FONT_CHOICES}
        value={value.epubFont}
        onChange={(epubFont) => onChange({ epubFont })}
      />
      <ChoiceGroup
        label={groupLabel("epubLineHeight")}
        choices={LINE_HEIGHT_CHOICES}
        value={value.epubLineHeight}
        onChange={(epubLineHeight) => onChange({ epubLineHeight })}
      />
      <ChoiceGroup
        label={groupLabel("epubAlign")}
        choices={ALIGN_CHOICES}
        value={value.epubAlign}
        onChange={(epubAlign) => onChange({ epubAlign })}
      />
    </>
  );
}
