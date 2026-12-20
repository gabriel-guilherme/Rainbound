import { joinCreators } from "../../books/creators";

import { CATALOG_LIMIT, type CatalogResult } from "../rules";

/*
 * Mangás e webtoons na AniList (GraphQL, sem chave). Cada resultado é a série
 * inteira, com o total de volumes quando ela já terminou.
 * Termos: uso comercial grátis até US$ 150 de receita por mês.
 */

const QUERY = `
query ($search: String, $perPage: Int) {
  Page(perPage: $perPage) {
    media(search: $search, type: MANGA, format_in: [MANGA, ONE_SHOT, NOVEL], sort: SEARCH_MATCH) {
      id
      title { romaji english }
      volumes
      startDate { year }
      coverImage { extraLarge large }
      staff(perPage: 6, sort: RELEVANCE) { edges { role node { name { full } } } }
    }
  }
}`;

type Media = {
  id: number;
  title: { romaji: string | null; english: string | null };
  volumes: number | null;
  startDate: { year: number | null };
  coverImage: { extraLarge: string | null; large: string | null };
  staff: { edges: { role: string; node: { name: { full: string } } }[] };
};

/*
 * Autores: quem faz a história (ou criou a obra) e depois quem faz a arte,
 * até 3, no formato do campo `creator`. Assistentes e afins ficam de fora.
 */
function mainCreator(media: Media) {
  const edges = media.staff.edges;
  const story = edges.filter((edge) => /^(story|original creator)/i.test(edge.role));
  const art = edges.filter((edge) => /^art\b/i.test(edge.role));

  return joinCreators([...story, ...art].map((edge) => edge.node.name.full).slice(0, 3));
}

export async function searchAniList(query: string): Promise<CatalogResult[]> {
  const response = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { search: query, perPage: CATALOG_LIMIT } }),
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`AniList respondeu ${response.status}`);

  const data: { data?: { Page?: { media?: Media[] } } } = await response.json();

  return (data.data?.Page?.media ?? []).map((media) => {
    const title = media.title.english ?? media.title.romaji ?? "";

    return {
      id: `anilist:${media.id}`,
      source: "anilist",
      title,
      creator: mainCreator(media),
      year: media.startDate.year,
      coverUrl: media.coverImage.extraLarge ?? media.coverImage.large,
      pageCount: null,
      seriesName: title,
      totalVolumes: media.volumes,
      sourceKey: `anilist:${media.id}`,
    };
  });
}
