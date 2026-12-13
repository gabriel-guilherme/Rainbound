import type { ReadingStatus } from "@/generated/prisma/enums";

import { isReadingStatus } from "../books/labels";
import { parseTutorialIds, type TutorialId } from "../tutorials/rules";
import {
  isLibraryView,
  sortOptions,
  type LibraryView,
  type SortOption,
} from "../books/library";

/*
 * Preferências que seguem a conta (User.preferences, JSON): leitor,
 * estante (visualização, ordem e filtros) e o aviso de widgets novos já
 * visto. Funções puras, usadas no servidor (lib/preferences/server.ts) e no
 * navegador. Tudo que vem do banco ou do navegador passa por aqui:
 * valor inválido vira o padrão.
 *
 * Ficam no aparelho, de propósito: o zoom do PDF e do CBZ (depende da
 * tela) e a arrumação dos widgets (lib/dashboardLayout.ts).
 */

/*
 * Tema do site (Configurações → Aparência). "midnight" é um escuro em
 * azul-ardósia bem fundo; "system" segue o aparelho (claro ou o escuro padrão).
 * Vai também num cookie, que o app/layout.tsx lê para pôr o tema no
 * <html> antes da página aparecer.
 */
export const APPEARANCE_VALUES = ["dark", "midnight", "light", "system"] as const;

export type Appearance = (typeof APPEARANCE_VALUES)[number];

export const DEFAULT_APPEARANCE: Appearance = "dark";

export const THEME_COOKIE = "rainbound-theme";

export function isAppearance(value: unknown): value is Appearance {
  return APPEARANCE_VALUES.includes(value as Appearance);
}

export function parseAppearance(value: unknown): Appearance {
  return isAppearance(value) ? value : DEFAULT_APPEARANCE;
}

export const READER_THEME_VALUES = ["night", "sepia", "light"] as const;

export type ReaderThemeValue = (typeof READER_THEME_VALUES)[number];

/* Tamanho do texto do EPUB: 1 = 18 px. */
export const EPUB_TEXT_SIZE = { min: 0.75, max: 2, step: 0.125 } as const;

export type ReaderPreferences = {
  theme: ReaderThemeValue;
  epubTextSize: number;
  /* Hora no rodapé. */
  showClock: boolean;
  /* Botão de cronômetro e timer no rodapé. */
  showSession: boolean;
  /* Sequência de leitura no rodapé. */
  showStreak: boolean;
};

/*
 * Arrumação das prateleiras na estante: a ordem e as minimizadas (só o
 * cabeçalho), com as de tipo e as da pessoa juntas. Chaves: "type:MANGA",
 * "shelf:12". O que não está em `order` (ex.: prateleira nova) vem depois,
 * na ordem padrão.
 */
export type ShelfLayout = {
  order: string[];
  collapsed: string[];
};

export type LibraryPreferences = {
  view: LibraryView;
  sort: SortOption;
  shelves: boolean;
  shelfLayout: ShelfLayout;
  /* "Sem séries": esconde os volumes de série (vale sem ?series= na URL). */
  hideSeries: boolean;
  /* Filtro de status (vale sem ?status= na URL); null: todos. */
  status: ReadingStatus | null;
};

export type UserPreferences = {
  appearance: Appearance;
  /* null: nunca salvou (o leitor usa o que estiver no navegador). */
  reader: ReaderPreferences | null;
  library: LibraryPreferences;
  /* Aviso de widgets novos já dispensado (o `id` de WIDGET_NEWS, lib/widgetNews.ts). */
  seenWidgetNews: string | null;
  /* Tutoriais já vistos (concluídos ou pulados): não abrem de novo. */
  seenTutorials: TutorialId[];
  /* Aviso dos tutoriais (o primeiro, ao entrar) já respondido. */
  tutorialIntroSeen: boolean;
};

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  theme: "night",
  epubTextSize: 1,
  showClock: true,
  showSession: true,
  showStreak: true,
};

export const DEFAULT_LIBRARY_PREFERENCES: LibraryPreferences = {
  view: "spines",
  sort: "added_desc",
  shelves: true,
  shelfLayout: { order: [], collapsed: [] },
  hideSeries: false,
  status: null,
};

const SHELF_KEY_PATTERN = /^(type:(BOOK|COMIC|MANGA)|shelf:[1-9]\d{0,9})$/;
const MAX_SHELF_KEYS = 300;

function parseShelfKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const keys = value.filter(
    (key): key is string => typeof key === "string" && SHELF_KEY_PATTERN.test(key),
  );

  return [...new Set(keys)].slice(0, MAX_SHELF_KEYS);
}

export function parseShelfLayout(value: unknown): ShelfLayout | null {
  const object = asObject(value);

  if (!object) return null;

  return { order: parseShelfKeys(object.order), collapsed: parseShelfKeys(object.collapsed) };
}

export function isReaderTheme(value: unknown): value is ReaderThemeValue {
  return READER_THEME_VALUES.includes(value as ReaderThemeValue);
}

export function isSortOption(value: unknown): value is SortOption {
  return sortOptions.some((option) => option.value === value);
}

export function clampEpubTextSize(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_READER_PREFERENCES.epubTextSize;
  }

  return Math.min(Math.max(value, EPUB_TEXT_SIZE.min), EPUB_TEXT_SIZE.max);
}

function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/* Preferências do leitor; campo inválido vira o padrão. Sem objeto: null. */
export function parseReaderPreferences(value: unknown): ReaderPreferences | null {
  const object = asObject(value);

  if (!object) return null;

  const flag = (key: keyof ReaderPreferences) =>
    typeof object[key] === "boolean"
      ? (object[key] as boolean)
      : (DEFAULT_READER_PREFERENCES[key] as boolean);

  return {
    theme: isReaderTheme(object.theme) ? object.theme : DEFAULT_READER_PREFERENCES.theme,
    epubTextSize: clampEpubTextSize(object.epubTextSize),
    showClock: flag("showClock"),
    showSession: flag("showSession"),
    showStreak: flag("showStreak"),
  };
}

/* Só os campos válidos da estante (para mudar um de cada vez). */
export function parseLibraryPatch(value: unknown): Partial<LibraryPreferences> {
  const object = asObject(value) ?? {};
  const patch: Partial<LibraryPreferences> = {};

  if (isLibraryView(object.view)) patch.view = object.view;
  if (isSortOption(object.sort)) patch.sort = object.sort;
  if (typeof object.shelves === "boolean") patch.shelves = object.shelves;
  if (typeof object.hideSeries === "boolean") patch.hideSeries = object.hideSeries;
  if (object.status === null || isReadingStatus(object.status)) patch.status = object.status;

  const shelfLayout = parseShelfLayout(object.shelfLayout);

  if (shelfLayout) patch.shelfLayout = shelfLayout;

  return patch;
}

/* O que está no banco, como as telas usam. */
export function parseUserPreferences(value: unknown): UserPreferences {
  const object = asObject(value) ?? {};

  return {
    appearance: parseAppearance(object.appearance),
    reader: parseReaderPreferences(object.reader),
    library: { ...DEFAULT_LIBRARY_PREFERENCES, ...parseLibraryPatch(object.library) },
    seenWidgetNews: typeof object.seenWidgetNews === "string" ? object.seenWidgetNews.slice(0, 40) : null,
    seenTutorials: parseTutorialIds(object.seenTutorials),
    tutorialIntroSeen: object.tutorialIntroSeen === true,
  };
}
