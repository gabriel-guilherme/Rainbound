"use client";

import { RectangleHorizontal, RectangleVertical } from "lucide-react";

import type { AutoScrollSpeed, StripGap, StripWidth } from "@rainbound/core/preferences/rules";

import type { StripDisplay } from "../readerTypes";
import { stripGroupLabel, stripOptionLabel } from "../stripOptions";
import ChoiceGroup, { type Choice } from "./ChoiceGroup";

type StripSettingsProps = {
  value: StripDisplay;
  onChange: (next: Partial<StripDisplay>) => void;
  parts?: readonly (keyof StripDisplay)[];
};

const ICON_SIZE = 18;

/* Duas páginas empilhadas, mais ou menos afastadas. */
function GapIcon({ gap }: { gap: number }) {
  const height = (20 - gap) / 2;

  return (
    <svg aria-hidden="true" width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="6" y="2" width="12" height={height} />
      <rect x="6" y={2 + height + gap} width="12" height={height} />
    </svg>
  );
}

const WIDTH_CHOICES: Choice<StripWidth>[] = [
  {
    value: "strip",
    label: `Largura: ${stripOptionLabel("stripWidth", "strip").toLowerCase()}`,
    content: <RectangleVertical size={ICON_SIZE} aria-hidden="true" />,
  },
  {
    value: "full",
    label: `Largura: ${stripOptionLabel("stripWidth", "full").toLowerCase()}`,
    content: <RectangleHorizontal size={ICON_SIZE} aria-hidden="true" />,
  },
];

const GAP_CHOICES: Choice<StripGap>[] = [
  { value: "none", label: `Espaço: ${stripOptionLabel("stripGap", "none").toLowerCase()}`, content: <GapIcon gap={0} /> },
  { value: "small", label: `Espaço ${stripOptionLabel("stripGap", "small").toLowerCase()}`, content: <GapIcon gap={3} /> },
  { value: "large", label: `Espaço ${stripOptionLabel("stripGap", "large").toLowerCase()}`, content: <GapIcon gap={7} /> },
];

const SPEED_CHOICES: Choice<AutoScrollSpeed>[] = (["slow", "medium", "fast"] as const).map((value) => ({
  value,
  label: `Rolagem automática ${stripOptionLabel("autoScrollSpeed", value).toLowerCase()}`,
  content: <span className="text-[11px]">{stripOptionLabel("autoScrollSpeed", value)}</span>,
}));

const ALL_PARTS = ["stripWidth", "stripGap", "autoScrollSpeed"] as const;

/* Rolagens (webtoon, CBZ e PDF; do EPUB, só a velocidade) no painel, em ícones. */
export default function StripSettings({ value, onChange, parts = ALL_PARTS }: StripSettingsProps) {
  return (
    <>
      {parts.includes("stripWidth") && (
        <ChoiceGroup
          label={stripGroupLabel("stripWidth")}
          choices={WIDTH_CHOICES}
          value={value.stripWidth}
          onChange={(stripWidth) => onChange({ stripWidth })}
        />
      )}
      {parts.includes("stripGap") && (
        <ChoiceGroup
          label={stripGroupLabel("stripGap")}
          choices={GAP_CHOICES}
          value={value.stripGap}
          onChange={(stripGap) => onChange({ stripGap })}
        />
      )}
      {parts.includes("autoScrollSpeed") && (
        <ChoiceGroup
          label={stripGroupLabel("autoScrollSpeed")}
          choices={SPEED_CHOICES}
          value={value.autoScrollSpeed}
          onChange={(autoScrollSpeed) => onChange({ autoScrollSpeed })}
        />
      )}
    </>
  );
}
