import type { ContentType } from "@/generated/prisma/enums";

/*
 * Chaves que dizem que livros e séries de pessoas diferentes são a mesma
 * obra (Explorar; usadas por lib/works/link.ts e pelas actions do
 * cadastro). Compartilhado entre servidor e navegador.
 */

/* Minúsculas, sem acento e sem pontuação: "O Senhor dos Anéis!" → "o senhor dos aneis". */
export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/*
 * Sobrenome do primeiro autor: "J. R. R. Tolkien", "Tolkien" e
 * "Tolkien, J. R. R." dão todos "tolkien".
 */
function creatorKey(creator: string | null | undefined) {
  if (!creator) return "";

  const first = creator.split(/[;&/]| e | and /i)[0];
  const [lastFirst] = first.split(",");
  const name = first.includes(",") ? lastFirst : first;
  const words = normalizeText(name).split(" ").filter(Boolean);

  return words.at(-1) ?? "";
}

/* Obra sem id de catálogo: título + sobrenome do autor + tipo. */
export function workMatchKey(title: string, creator: string | null | undefined, type: ContentType) {
  return `${type}|${normalizeText(title)}|${creatorKey(creator)}`;
}

/* Série: nome + tipo (o autor costuma faltar ou variar entre as pessoas). */
export function seriesMatchKey(name: string, type: ContentType) {
  return `${type}|${normalizeText(name)}`;
}

/*
 * Ids dos catálogos de busca que identificam uma obra ou uma série
 * (lib/search). AniList e Metron (série) são séries; Open Library (obra)
 * e Metron (edição) são obras.
 */
const WORK_SOURCE_KEY = /^(openlibrary:\/works\/OL\d+W|metron:issue:\d+)$/;
const SERIES_SOURCE_KEY = /^(anilist:\d+|metron:series:\d+)$/;

export function parseWorkSourceKey(value: unknown) {
  return typeof value === "string" && WORK_SOURCE_KEY.test(value) ? value : null;
}

/* Id de obra ou série do Explorar vindo de um formulário ("Colocar na estante"). */
export function parseExploreId(value: unknown) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseSeriesSourceKey(value: unknown) {
  return typeof value === "string" && SERIES_SOURCE_KEY.test(value) ? value : null;
}
