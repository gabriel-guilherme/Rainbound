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

import type { PageDirection, PageFit, PageFlow, PageLayout, PageSpread } from "@/lib/preferences/rules";

import { isPageGroupDisabled, pageGroupLabel, pageOptionLabel } from "../pageOptions";
import ChoiceGroup, { type Choice } from "./ChoiceGroup";

type PageLayoutSettingsProps = {
  value: PageLayout;
  onChange: (next: Partial<PageLayout>) => void;
};

const ICON_SIZE = 18;

const FIT_CHOICES: Choice<PageFit>[] = [
  { value: "page", label: pageOptionLabel("fit", "page"), content: <Scan size={ICON_SIZE} aria-hidden="true" /> },
  {
    value: "width",
    label: `Ajustar à ${pageOptionLabel("fit", "width").toLowerCase()}`,
    content: <MoveHorizontal size={ICON_SIZE} aria-hidden="true" />,
  },
  {
    value: "height",
    label: `Ajustar à ${pageOptionLabel("fit", "height").toLowerCase()}`,
    content: <MoveVertical size={ICON_SIZE} aria-hidden="true" />,
  },
];

const SPREAD_CHOICES: Choice<PageSpread>[] = [
  { value: "single", label: "Uma página", content: <RectangleVertical size={ICON_SIZE} aria-hidden="true" /> },
  { value: "auto", label: "Duas páginas (se couber)", content: <Columns2 size={ICON_SIZE} aria-hidden="true" /> },
];

const FLOW_CHOICES: Choice<PageFlow>[] = [
  {
    value: "paginated",
    label: pageOptionLabel("flow", "paginated"),
    content: <GalleryHorizontal size={ICON_SIZE} aria-hidden="true" />,
  },
  {
    value: "scrolled",
    label: pageOptionLabel("flow", "scrolled"),
    content: <GalleryVertical size={ICON_SIZE} aria-hidden="true" />,
  },
];

const DIRECTION_CHOICES: Choice<PageDirection>[] = [
  {
    value: "auto",
    label: "Sentido automático (mangá da direita para a esquerda)",
    content: <span className="text-[11px]">Auto</span>,
  },
  { value: "ltr", label: pageOptionLabel("direction", "ltr"), content: <ArrowRight size={ICON_SIZE} aria-hidden="true" /> },
  { value: "rtl", label: pageOptionLabel("direction", "rtl"), content: <ArrowLeft size={ICON_SIZE} aria-hidden="true" /> },
];

/*
 * Layout das páginas (PDF e quadrinhos em CBZ) no painel de Configurações
 * do leitor (seção Página), em ícones: ajuste, páginas na tela, leitura e
 * sentido. Na Rolagem só a própria escolha de leitura vale (as outras
 * ficam apagadas). Cada formato guarda o seu na conta (useReaderSettings).
 */
export default function PageLayoutSettings({ value, onChange }: PageLayoutSettingsProps) {
  return (
    <>
      <ChoiceGroup
        label={pageGroupLabel("fit")}
        choices={FIT_CHOICES}
        value={value.fit}
        onChange={(fit) => onChange({ fit })}
        disabled={isPageGroupDisabled("fit", value)}
      />
      <ChoiceGroup
        label={pageGroupLabel("spread")}
        choices={SPREAD_CHOICES}
        value={value.spread}
        onChange={(spread) => onChange({ spread })}
        disabled={isPageGroupDisabled("spread", value)}
      />
      <ChoiceGroup
        label={pageGroupLabel("flow")}
        choices={FLOW_CHOICES}
        value={value.flow}
        onChange={(flow) => onChange({ flow })}
      />
      <ChoiceGroup
        label={pageGroupLabel("direction")}
        choices={DIRECTION_CHOICES}
        value={value.direction}
        onChange={(direction) => onChange({ direction })}
        disabled={isPageGroupDisabled("direction", value)}
      />
    </>
  );
}
