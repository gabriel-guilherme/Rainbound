import { unstable_cache } from "next/cache";

import { ContentType } from "@/generated/prisma/enums";

import { searchAniList } from "./anilist";
import { isMetronConfigured, searchMetron } from "./metron";
import { lookupIsbn, searchOpenLibrary } from "./openLibrary";
import { parseIsbn, type CatalogMode, type CatalogResult } from "./rules";

const WORK_MODE_SERIES = 3;

/*
 * Cache à parte, por um dia: a AniList é POST (GraphQL) e o Metron manda
 * login no cabeçalho, e o fetch do Next não guarda nenhum dos dois.
 */
const DAY = 60 * 60 * 24;
const cachedAniList = unstable_cache(searchAniList, ["catalog-anilist"], { revalidate: DAY });
const cachedMetron = unstable_cache(searchMetron, ["catalog-metron"], { revalidate: DAY });

/*
 * Escolhe a fonte pela busca: ISBN → edição exata no Open Library;
 * mangá e webtoon → AniList (lá os webtoons são "manga" coreanos/chineses); quadrinho → Metron (se configurado); o resto, Open
 * Library em português. No modo obra, mangá e quadrinho juntam as duas:
 * a série da fonte do tipo primeiro e, depois, os volumes soltos do Open
 * Library (lá muitos mangás estão volume a volume, com capa e páginas).
 * Se a fonte do tipo falhar ou não achar nada, fica só o Open Library.
 */
export async function searchCatalog(query: string, type: ContentType, mode: CatalogMode): Promise<CatalogResult[]> {
  const isbn = parseIsbn(query);

  if (isbn) return lookupIsbn(isbn);

  const primary =
    type === ContentType.MANGA || type === ContentType.WEBTOON
      ? () => cachedAniList(query)
      : type === ContentType.COMIC && isMetronConfigured()
        ? () => cachedMetron(query, mode)
        : null;

  if (!primary) return searchOpenLibrary(query, mode);

  const fromPrimary = primary().catch((error) => {
    console.error("Busca no catálogo falhou:", error);
    return [] as CatalogResult[];
  });

  if (mode === "series") {
    const results = await fromPrimary;
    return results.length > 0 ? results : searchOpenLibrary(query, mode);
  }

  const [series, volumes] = await Promise.all([fromPrimary, searchOpenLibrary(query, mode).catch(() => null)]);

  if (series.length === 0 && volumes === null) throw new Error("Nenhuma fonte respondeu");

  return [...series.slice(0, WORK_MODE_SERIES), ...(volumes ?? [])];
}
