import type { AutoScrollSpeed, StripGap, StripWidth } from "@rainbound/core/preferences/rules";

import type { StripDisplay } from "./readerTypes";

/* Rótulos da rolagem de imagens: painel e Configurações → Leitor. */

type Option<T extends string> = { value: T; label: string };

export type StripOptionGroup = {
  [K in keyof StripDisplay]: {
    key: K;
    label: string;
    options: readonly Option<StripDisplay[K]>[];
  };
}[keyof StripDisplay];

const WIDTH_OPTIONS: readonly Option<StripWidth>[] = [
  { value: "strip", label: "Tira" },
  { value: "full", label: "Tela toda" },
];

const GAP_OPTIONS: readonly Option<StripGap>[] = [
  { value: "none", label: "Nenhum" },
  { value: "small", label: "Pequeno" },
  { value: "large", label: "Grande" },
];

const SPEED_OPTIONS: readonly Option<AutoScrollSpeed>[] = [
  { value: "slow", label: "Lenta" },
  { value: "medium", label: "Média" },
  { value: "fast", label: "Rápida" },
];

export const STRIP_GROUPS: StripOptionGroup[] = [
  { key: "stripWidth", label: "Largura", options: WIDTH_OPTIONS },
  { key: "stripGap", label: "Espaço entre páginas", options: GAP_OPTIONS },
  { key: "autoScrollSpeed", label: "Rolagem automática", options: SPEED_OPTIONS },
];

export function stripOptionLabel(key: keyof StripDisplay, value: string) {
  const group = STRIP_GROUPS.find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

export function stripGroupLabel(key: keyof StripDisplay) {
  return STRIP_GROUPS.find((item) => item.key === key)?.label ?? key;
}

export const STRIP_GAP_PX: Record<StripGap, number> = { none: 0, small: 8, large: 24 };
