import type { ReadingStatus } from "@rainbound/db/enums";

import { isReadingStatus } from "../books/labels";
import {
  isLibraryView,
  sortOptions,
  type LibraryView,
  type SortOption,
} from "../books/library";
import { asObject } from "./parse";


/*
 * Arrumação das prateleiras na estante: a ordem e as minimizadas (só o
 * cabeçalho). Chaves: "shelf:12" (as da pessoa, na visão por prateleiras),
 * "type:MANGA" e "series" (as abas, que seguem a mesma ordem). O que não
 * está em `order` (ex.: prateleira nova) vem depois, na ordem padrão.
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

export const DEFAULT_LIBRARY_PREFERENCES: LibraryPreferences = {
  view: "spines",
  sort: "added_desc",
  shelves: true,
  shelfLayout: { order: [], collapsed: [] },
  hideSeries: false,
  status: null,
};

const SHELF_KEY_PATTERN = /^(type:(BOOK|COMIC|MANGA|WEBTOON)|shelf:[1-9]\d{0,9}|series)$/;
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

export function isSortOption(value: unknown): value is SortOption {
  return sortOptions.some((option) => option.value === value);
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
