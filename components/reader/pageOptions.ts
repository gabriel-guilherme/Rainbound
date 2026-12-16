import type {
  PageDirection,
  PageFit,
  PageFlow,
  PageLayout,
  PageSpread,
} from "@/lib/preferences/rules";

/*
 * Rótulos das opções de layout das páginas (PDF e quadrinhos em CBZ),
 * usados no painel do leitor (PageLayoutSettings, com ícones) e em
 * Configurações → Leitor. O efeito de cada uma fica nos motores
 * (ComicReader, PdfReader e, na rolagem, WebtoonReader e
 * PdfScrollReader) e no Reader (sentido).
 */

type Option<T extends string> = { value: T; label: string };

export type PageOptionGroup = {
  [K in keyof PageLayout]: {
    key: K;
    label: string;
    options: readonly Option<PageLayout[K]>[];
  };
}[keyof PageLayout];

const FIT_OPTIONS: readonly Option<PageFit>[] = [
  { value: "page", label: "Página inteira" },
  { value: "width", label: "Largura" },
  { value: "height", label: "Altura" },
];

const SPREAD_OPTIONS: readonly Option<PageSpread>[] = [
  { value: "single", label: "Uma" },
  { value: "auto", label: "Duas se couber" },
];

const FLOW_OPTIONS: readonly Option<PageFlow>[] = [
  { value: "paginated", label: "Páginas" },
  { value: "scrolled", label: "Rolagem" },
];

const DIRECTION_OPTIONS: readonly Option<PageDirection>[] = [
  { value: "auto", label: "Automático" },
  { value: "ltr", label: "Esquerda → direita" },
  { value: "rtl", label: "Direita → esquerda" },
];

export const PAGE_GROUPS: PageOptionGroup[] = [
  { key: "fit", label: "Ajuste", options: FIT_OPTIONS },
  { key: "spread", label: "Páginas na tela", options: SPREAD_OPTIONS },
  { key: "flow", label: "Leitura", options: FLOW_OPTIONS },
  { key: "direction", label: "Sentido", options: DIRECTION_OPTIONS },
];

/* Nome de uma opção (o mesmo no painel e em Configurações → Leitor). */
export function pageOptionLabel(key: keyof PageLayout, value: string) {
  const group = PAGE_GROUPS.find((item) => item.key === key);

  return group?.options.find((option) => option.value === value)?.label ?? value;
}

export function pageGroupLabel(key: keyof PageLayout) {
  return PAGE_GROUPS.find((item) => item.key === key)?.label ?? key;
}

/*
 * Na rolagem as páginas ficam uma embaixo da outra: ajuste, páginas lado
 * a lado e sentido não se aplicam.
 */
export function isPageGroupDisabled(key: keyof PageLayout, value: PageLayout) {
  return value.flow === "scrolled" && key !== "flow";
}
