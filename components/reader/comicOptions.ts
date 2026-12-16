import type { ComicDirection, ComicFit, ComicFlow, ComicSpread } from "@/lib/preferences/rules";

import type { ComicDisplay } from "./readerTypes";

/*
 * Rótulos das opções dos quadrinhos em CBZ, usados no painel do leitor
 * (ComicDisplaySettings, com ícones) e em Configurações → Leitor. O
 * efeito de cada uma fica no ComicReader (ajuste, páginas), no Reader
 * (sentido) e no WebtoonReader (rolagem).
 */

type Option<T extends string> = { value: T; label: string };

export type ComicOptionGroup = {
  [K in keyof ComicDisplay]: {
    key: K;
    label: string;
    options: readonly Option<ComicDisplay[K]>[];
  };
}[keyof ComicDisplay];

const FIT_OPTIONS: readonly Option<ComicFit>[] = [
  { value: "page", label: "Página inteira" },
  { value: "width", label: "Largura" },
  { value: "height", label: "Altura" },
];

const SPREAD_OPTIONS: readonly Option<ComicSpread>[] = [
  { value: "single", label: "Uma" },
  { value: "auto", label: "Duas se couber" },
];

const FLOW_OPTIONS: readonly Option<ComicFlow>[] = [
  { value: "paginated", label: "Páginas" },
  { value: "scrolled", label: "Rolagem" },
];

const DIRECTION_OPTIONS: readonly Option<ComicDirection>[] = [
  { value: "auto", label: "Automático" },
  { value: "ltr", label: "Esquerda → direita" },
  { value: "rtl", label: "Direita → esquerda" },
];

export const COMIC_GROUPS: ComicOptionGroup[] = [
  { key: "comicFit", label: "Ajuste", options: FIT_OPTIONS },
  { key: "comicSpread", label: "Páginas na tela", options: SPREAD_OPTIONS },
  { key: "comicFlow", label: "Leitura", options: FLOW_OPTIONS },
  { key: "comicDirection", label: "Sentido", options: DIRECTION_OPTIONS },
];

/* Nome de uma opção (o mesmo no painel e em Configurações → Leitor). */
export function comicOptionLabel(key: keyof ComicDisplay, value: string) {
  const group = COMIC_GROUPS.find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

export function comicGroupLabel(key: keyof ComicDisplay) {
  return COMIC_GROUPS.find((item) => item.key === key)?.label ?? key;
}

/*
 * Na rolagem (WebtoonReader) as páginas ficam uma embaixo da outra:
 * ajuste, páginas lado a lado e sentido não se aplicam.
 */
export function isComicGroupDisabled(key: keyof ComicDisplay, value: ComicDisplay) {
  return value.comicFlow === "scrolled" && key !== "comicFlow";
}
