import { CATALOG_LIMIT, type CatalogMode, type CatalogResult } from "./rules";

/*
 * Quadrinhos no Metron (metron.cloud, comunitário, dados CC BY-SA 4.0).
 * Pede login de uma conta grátis (METRON_USERNAME / METRON_PASSWORD);
 * sem elas, a busca de quadrinhos fica só com o Open Library.
 */

const BASE = "https://metron.cloud/api";

type SeriesItem = { id: number; series: string; year_began: number | null; issue_count: number | null };
type IssueItem = {
  id: number;
  series: { name: string; year_began: number | null };
  number: string;
  cover_date: string | null;
  image: string | null;
};

export function isMetronConfigured() {
  return Boolean(process.env.METRON_USERNAME && process.env.METRON_PASSWORD);
}

async function getJson<T>(path: string, params: Record<string, string>): Promise<T> {
  const auth = Buffer.from(`${process.env.METRON_USERNAME}:${process.env.METRON_PASSWORD}`).toString("base64");
  const response = await fetch(`${BASE}${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Basic ${auth}`, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) throw new Error(`Metron respondeu ${response.status}`);

  return response.json() as Promise<T>;
}

/* "Saga (2012)" → "Saga": o ano já vai em `year`. */
function cleanSeriesName(name: string) {
  return name.replace(/\s*\(\d{4}\)\s*$/, "").trim();
}

export async function searchMetron(query: string, mode: CatalogMode): Promise<CatalogResult[]> {
  if (mode === "series") {
    const data = await getJson<{ results?: SeriesItem[] }>("/series/", { name: query });

    return (data.results ?? []).slice(0, CATALOG_LIMIT).map((series) => {
      const name = cleanSeriesName(series.series);

      return {
        id: `metron:series:${series.id}`,
        source: "metron",
        title: name,
        creator: null,
        year: series.year_began,
        coverUrl: null,
        pageCount: null,
        seriesName: name,
        totalVolumes: series.issue_count,
      };
    });
  }

  const data = await getJson<{ results?: IssueItem[] }>("/issue/", { series_name: query });

  return (data.results ?? []).slice(0, CATALOG_LIMIT).map((issue) => {
    const name = cleanSeriesName(issue.series.name);

    return {
      id: `metron:issue:${issue.id}`,
      source: "metron",
      title: `${name} #${issue.number}`,
      creator: null,
      year: Number(issue.cover_date?.slice(0, 4)) || issue.series.year_began,
      coverUrl: issue.image,
      pageCount: null,
      seriesName: name,
      totalVolumes: null,
    };
  });
}

const ISSUE_PAGES_MAX = 5;

/*
 * Capas das edições de uma série, pelo número ("3" → URL), para a capa de
 * cada volume. Vai página por página (até ISSUE_PAGES_MAX) e fica só com
 * a série de nome igual ao pedido, se houver.
 */
export async function listMetronIssueCovers(seriesName: string): Promise<Record<string, string>> {
  const issues: IssueItem[] = [];
  let page = 1;

  while (page <= ISSUE_PAGES_MAX) {
    const data = await getJson<{ results?: IssueItem[]; next?: string | null }>("/issue/", {
      series_name: seriesName,
      page: String(page),
    });

    issues.push(...(data.results ?? []));
    if (!data.next) break;
    page += 1;
  }

  const wanted = seriesName.trim().toLocaleLowerCase("pt-BR");
  const exact = issues.filter((issue) => cleanSeriesName(issue.series.name).toLocaleLowerCase("pt-BR") === wanted);
  const covers: Record<string, string> = {};

  for (const issue of exact.length > 0 ? exact : issues) {
    const number = Number(issue.number.replace(",", "."));

    if (issue.image && Number.isFinite(number) && !(String(number) in covers)) covers[String(number)] = issue.image;
  }

  return covers;
}
