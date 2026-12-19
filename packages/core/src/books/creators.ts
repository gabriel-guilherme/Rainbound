/*
 * Vários autores numa obra ou série. Ficam no mesmo campo `creator`
 * (Book, Series, Work, WorkSeries), separados por "; ", sem migration: a
 * chave das obras (works/keys.ts) já usa o primeiro antes do ";".
 * Compartilhado entre servidor e navegador.
 */

export const CREATOR_SEPARATOR = "; ";
export const MAX_CREATORS = 10;
export const CREATOR_MAX_LENGTH = 120;

function clean(names: string[]) {
  const seen = new Set<string>();
  const list: string[] = [];

  for (const raw of names) {
    const name = raw.trim().replace(/\s+/g, " ").slice(0, CREATOR_MAX_LENGTH);
    const key = name.toLocaleLowerCase("pt-BR");

    if (!name || seen.has(key)) continue;

    seen.add(key);
    list.push(name);
  }

  return list.slice(0, MAX_CREATORS);
}

/* Do banco: "A; B" → ["A", "B"]. */
export function parseCreators(value: string | null | undefined) {
  return value ? clean(value.split(";")) : [];
}

/* Para o banco: lista → "A; B" (vazia → null). */
export function joinCreators(names: string[]) {
  const list = clean(names);

  return list.length > 0 ? list.join(CREATOR_SEPARATOR) : null;
}

/* Texto digitado num campo único (cabeçalhos): vírgula ou ponto e vírgula separam. */
export function parseCreatorsText(text: string) {
  return clean(text.split(/[;,]/));
}

/* Para mostrar: "A, B". */
export function formatCreators(value: string | null | undefined) {
  return parseCreators(value).join(", ");
}

/* Os autores para mostrar, ou "Autor desconhecido" sem nenhum. */
export function creatorsLabel(value: string | null | undefined) {
  return formatCreators(value) || "Autor desconhecido";
}

export function firstCreator(value: string | null | undefined) {
  return parseCreators(value)[0] ?? null;
}

export function normalizeCreatorName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/* Têm algum autor em comum (sugestão de série, livros da série primeiro). */
export function sharesCreator(a: string | null | undefined, b: string | null | undefined) {
  const names = new Set(parseCreators(a).map(normalizeCreatorName));

  return parseCreators(b).some((name) => names.has(normalizeCreatorName(name)));
}
