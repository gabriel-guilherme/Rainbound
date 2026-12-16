"use client";

import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  GalleryHorizontal,
  GalleryVertical,
  MoveHorizontal,
  MoveVertical,
  RectangleVertical,
  Scan,
} from "lucide-react";

import type { ComicDirection, ComicFit, ComicFlow, ComicSpread } from "@/lib/preferences/rules";

import { comicGroupLabel, comicOptionLabel, isComicGroupDisabled } from "../comicOptions";
import type { ComicDisplay } from "../readerTypes";
import ChoiceGroup, { type Choice } from "./ChoiceGroup";

type ComicDisplaySettingsProps = {
  value: ComicDisplay;
  onChange: (next: Partial<ComicDisplay>) => void;
};

const ICON_SIZE = 18;

const FIT_CHOICES: Choice<ComicFit>[] = [
  { value: "page", label: comicOptionLabel("comicFit", "page"), content: <Scan size={ICON_SIZE} aria-hidden="true" /> },
  {
    value: "width",
    label: `Ajustar à ${comicOptionLabel("comicFit", "width").toLowerCase()}`,
    content: <MoveHorizontal size={ICON_SIZE} aria-hidden="true" />,
  },
  {
    value: "height",
    label: `Ajustar à ${comicOptionLabel("comicFit", "height").toLowerCase()}`,
    content: <MoveVertical size={ICON_SIZE} aria-hidden="true" />,
  },
];

const SPREAD_CHOICES: Choice<ComicSpread>[] = [
  { value: "single", label: "Uma página", content: <RectangleVertical size={ICON_SIZE} aria-hidden="true" /> },
  { value: "auto", label: "Duas páginas (se couber)", content: <Columns2 size={ICON_SIZE} aria-hidden="true" /> },
];

const FLOW_CHOICES: Choice<ComicFlow>[] = [
  {
    value: "paginated",
    label: comicOptionLabel("comicFlow", "paginated"),
    content: <GalleryHorizontal size={ICON_SIZE} aria-hidden="true" />,
  },
  {
    value: "scrolled",
    label: comicOptionLabel("comicFlow", "scrolled"),
    content: <GalleryVertical size={ICON_SIZE} aria-hidden="true" />,
  },
];

const DIRECTION_CHOICES: Choice<ComicDirection>[] = [
  {
    value: "auto",
    label: "Sentido automático (mangá da direita para a esquerda)",
    content: <span className="text-[11px]">Auto</span>,
  },
  { value: "ltr", label: comicOptionLabel("comicDirection", "ltr"), content: <ArrowRight size={ICON_SIZE} aria-hidden="true" /> },
  { value: "rtl", label: comicOptionLabel("comicDirection", "rtl"), content: <ArrowLeft size={ICON_SIZE} aria-hidden="true" /> },
];

/*
 * Opções dos quadrinhos em CBZ no painel de Configurações do leitor (seção
 * Página), em ícones: ajuste, páginas na tela, leitura e sentido. Na
 * Rolagem só a própria escolha de leitura vale (as outras ficam apagadas).
 * Segue a conta (useReaderSettings).
 */
export default function ComicDisplaySettings({ value, onChange }: ComicDisplaySettingsProps) {
  return (
    <>
      <ChoiceGroup
        label={comicGroupLabel("comicFit")}
        choices={FIT_CHOICES}
        value={value.comicFit}
        onChange={(comicFit) => onChange({ comicFit })}
        disabled={isComicGroupDisabled("comicFit", value)}
      />
      <ChoiceGroup
        label={comicGroupLabel("comicSpread")}
        choices={SPREAD_CHOICES}
        value={value.comicSpread}
        onChange={(comicSpread) => onChange({ comicSpread })}
        disabled={isComicGroupDisabled("comicSpread", value)}
      />
      <ChoiceGroup
        label={comicGroupLabel("comicFlow")}
        choices={FLOW_CHOICES}
        value={value.comicFlow}
        onChange={(comicFlow) => onChange({ comicFlow })}
      />
      <ChoiceGroup
        label={comicGroupLabel("comicDirection")}
        choices={DIRECTION_CHOICES}
        value={value.comicDirection}
        onChange={(comicDirection) => onChange({ comicDirection })}
        disabled={isComicGroupDisabled("comicDirection", value)}
      />
    </>
  );
}
