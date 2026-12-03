import { ContentType } from "@/generated/prisma/enums";

/*
 * Busca de obras e séries em catálogos públicos (compartilhado entre o
 * servidor, que consulta as fontes, e o navegador, que mostra os
 * resultados): Open Library para livros e ISBN, AniList para mangás e
 * Metron para quadrinhos.
 */

export type CatalogSource = "openlibrary" | "anilist" | "metron";

export const SOURCE_LABEL: Record<CatalogSource, string> = {
  openlibrary: "Open Library",
  anilist: "AniList",
  metron: "Metron",
};

export type CatalogMode = "work" | "series";

export type CatalogResult = {
  id: string;
  source: CatalogSource;
  title: string;
  creator: string | null;
  year: number | null;
  coverUrl: string | null;
  pageCount: number | null;
  seriesName: string | null;
  totalVolumes: number | null;
  /*
   * Id que identifica a obra ou a série no Explorar (lib/works/rules.ts):
   * a obra do Open Library (não a edição), a série da AniList ou do Metron
   * e a edição do Metron. Vazio quando a fonte não tem um id estável.
   */
  sourceKey: string | null;
};

export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 120;
export const CATALOG_LIMIT = 8;

export function parseIsbn(value: string) {
  const digits = value.replace(/[\s-]/g, "").toUpperCase();

  return /^(97[89]\d{10}|\d{9}[\dX])$/.test(digits) ? digits : null;
}

export function parseCatalogType(value: unknown): ContentType {
  return Object.values(ContentType).includes(value as ContentType) ? (value as ContentType) : ContentType.BOOK;
}

/*
 * Nome da série a partir do título de um volume: tira "vol. 3", "#3",
 * "v. 3" e também o número solto no fim ("HUNTER×HUNTER 1").
 */
export function seriesNameFromTitle(title: string) {
  const withoutLabel = title.replace(/[\s,:\-–]*(vol(ume)?\.?|v\.|#)\s*\d+.*$/i, "").trim();

  if (withoutLabel && withoutLabel !== title.trim()) return withoutLabel;

  return title.replace(/[\s,:\-–]+\d+([.,]\d+)?\s*$/, "").trim() || title;
}
