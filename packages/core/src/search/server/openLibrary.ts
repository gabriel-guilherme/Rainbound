import { joinCreators } from "../../books/creators";
import { cached } from "../../common/server/runtime";

import { CATALOG_LIMIT, seriesNameFromTitle, type CatalogMode, type CatalogResult } from "../rules";

const BASE = "https://openlibrary.org";
const DAY = 60 * 60 * 24;
const HEADERS = { "User-Agent": "Rainbound (leitor e estante pessoal)" };

type SearchDoc = {
  key: string;
  title: string;
  author_name?: string[];
  author_alternative_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  number_of_pages_median?: number;
  editions?: { docs?: { key?: string; title?: string; cover_i?: number }[] };
};

type Edition = {
  title?: string;
  covers?: number[];
  number_of_pages?: number;
  publish_date?: string;
};

export function openLibraryCoverUrl(coverId: number, size: "S" | "M" | "L" = "L") {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/*
 * Nome do autor em letras latinas quando houver: no Open Library o
 * primeiro nome de um mangaká costuma vir em japonês (冨樫義博), e a
 * forma "Yoshihiro Togashi" fica entre os nomes alternativos.
 */
function readableAuthor(doc: SearchDoc) {
  const first = doc.author_name?.[0] ?? null;

  if (!first || /\p{Script=Latin}/u.test(first)) return first;

  return doc.author_alternative_name?.find((name) => /^[\p{Script=Latin}\s.,'-]+$/u.test(name)) ?? first;
}

/*
 * Todos os autores (até 4), no formato do campo `creator`. Do segundo em
 * diante, só os em letras latinas: os nomes alternativos não dizem de
 * qual autor são.
 */
function readableAuthors(doc: SearchDoc) {
  const others = (doc.author_name ?? []).slice(1).filter((name) => /\p{Script=Latin}/u.test(name));
  const first = readableAuthor(doc);

  return joinCreators([...(first ? [first] : []), ...others].slice(0, 4));
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`Open Library respondeu ${response.status}`);

  return response.json();
}

/* Um dia de cache por URL (runtime.ts). */
const cachedJson = cached(fetchJson, ["open-library"], { revalidate: DAY });

function getJson<T>(url: string): Promise<T> {
  return cachedJson(url) as Promise<T>;
}

const SEARCH_FIELDS = [
  "key",
  "title",
  "author_name",
  "author_alternative_name",
  "first_publish_year",
  "cover_i",
  "number_of_pages_median",
  "editions",
  "editions.key",
  "editions.title",
  "editions.cover_i",
].join(",");

/*
 * Busca por texto, preferindo a edição em português (`lang=por`): sem
 * isso vinha o título original e a capa de qualquer edição ("Steelheart"
 * no lugar de "Coração de Aço").
 */
export async function searchOpenLibrary(query: string, mode: CatalogMode): Promise<CatalogResult[]> {
  const limit = mode === "series" ? CATALOG_LIMIT * 3 : CATALOG_LIMIT;
  const params = new URLSearchParams({ q: query, lang: "por", limit: String(limit), fields: SEARCH_FIELDS });
  const data = await getJson<{ docs?: SearchDoc[] }>(`${BASE}/search.json?${params}`);

  const results = (data.docs ?? []).map((doc): CatalogResult => {
    const edition = doc.editions?.docs?.[0];
    const title = edition?.title ?? doc.title;
    const cover = edition?.cover_i ?? doc.cover_i;

    return {
      id: `openlibrary:${edition?.key ?? doc.key}`,
      source: "openlibrary",
      title,
      creator: readableAuthors(doc),
      year: doc.first_publish_year ?? null,
      coverUrl: cover ? openLibraryCoverUrl(cover) : null,
      /* Mediana das edições: só uma sugestão, editável. */
      pageCount: doc.number_of_pages_median ?? null,
      seriesName: null,
      totalVolumes: null,
      sourceKey: mode === "work" ? `openlibrary:${doc.key}` : null,
    };
  });

  if (mode === "work") return results;

  /* Série: um resultado por nome ("HUNTER×HUNTER 1", "2", "3"... viram um só). */
  const seen = new Set<string>();

  return results.flatMap((result) => {
    const name = seriesNameFromTitle(result.title);
    const key = name.toLocaleLowerCase("pt-BR");

    if (seen.has(key)) return [];
    seen.add(key);

    return [{ ...result, title: name, seriesName: name, sourceKey: null }];
  }).slice(0, CATALOG_LIMIT);
}

/*
 * ISBN: a edição exata (título, capa e páginas dela), mais o autor, que
 * a edição só traz como referência e a busca traz pelo nome.
 */
export async function lookupIsbn(isbn: string): Promise<CatalogResult[]> {
  const [edition, search] = await Promise.all([
    getJson<Edition>(`${BASE}/isbn/${isbn}.json`).catch(() => null),
    getJson<{ docs?: SearchDoc[] }>(
      `${BASE}/search.json?${new URLSearchParams({ q: `isbn:${isbn}`, limit: "1", fields: SEARCH_FIELDS })}`,
    ),
  ]);
  const doc = search.docs?.[0];

  if (!edition && !doc) return [];

  const cover = edition?.covers?.find((id) => id > 0) ?? doc?.editions?.docs?.[0]?.cover_i ?? doc?.cover_i;
  const year = Number(edition?.publish_date?.match(/\d{4}/)?.[0]);

  return [
    {
      id: `openlibrary:isbn:${isbn}`,
      source: "openlibrary",
      title: edition?.title ?? doc?.editions?.docs?.[0]?.title ?? doc?.title ?? isbn,
      creator: doc ? readableAuthors(doc) : null,
      year: year || doc?.first_publish_year || null,
      coverUrl: cover ? openLibraryCoverUrl(cover) : null,
      pageCount: edition?.number_of_pages ?? doc?.number_of_pages_median ?? null,
      seriesName: null,
      totalVolumes: null,
      sourceKey: doc ? `openlibrary:${doc.key}` : null,
    },
  ];
}

export async function searchOpenLibraryCovers(query: string, limit: number) {
  const params = new URLSearchParams({ q: query, lang: "por", limit: String(limit), fields: SEARCH_FIELDS });
  const data = await getJson<{ docs?: SearchDoc[] }>(`${BASE}/search.json?${params}`);

  return (data.docs ?? []).flatMap((doc) => {
    const edition = doc.editions?.docs?.[0];
    const cover = edition?.cover_i ?? doc.cover_i;

    if (!cover) return [];

    /* O título da obra e o da edição podem trazer o número de jeitos diferentes. */
    return [doc.title, edition?.title]
      .filter((title): title is string => Boolean(title))
      .map((title) => ({ title, coverUrl: openLibraryCoverUrl(cover) }));
  });
}
