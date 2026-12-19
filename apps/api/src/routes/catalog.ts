import { z } from "zod";

import { CatalogResultSchema } from "@rainbound/core/search/contracts";
import { allowedCoverUrl } from "@rainbound/core/books/covers";
import { MAX_QUERY_LENGTH, MIN_QUERY_LENGTH, parseCatalogType } from "@rainbound/core/search/rules";
import { searchCatalog } from "@rainbound/core/search/server/search";
import { COVERS_PER_REQUEST, findVolumeCovers } from "@rainbound/core/search/server/volumeCovers";
import { parseSeriesName, parseVolumeNumber } from "@rainbound/core/series/rules";
import { parseVolumeNames } from "@rainbound/core/series/titles";

import { endpoint } from "../http/endpoint";
import { createRouter } from "../http/openapi";

/*
 * Busca nos catálogos externos para os formulários de cadastro (Open
 * Library, AniList, Metron; core/search) e as capas de cada volume.
 */

export const catalogRoutes = createRouter();
const tags = ["Catálogo"];

endpoint(catalogRoutes, {
  method: "get",
  path: "/catalog/search",
  tags,
  summary: "Busca obras ou séries nos catálogos",
  query: z.object({
    q: z.string().optional(),
    tipo: z.string().optional().meta({ description: "livro, quadrinho, manga, webtoon" }),
    modo: z.string().optional().meta({ description: "obra (padrão) ou serie" }),
  }),
  response: z.object({ results: z.array(CatalogResultSchema) }),
  handler: async ({ query, c }) => {
    const q = (query.q ?? "").trim().slice(0, MAX_QUERY_LENGTH);

    if (q.length < MIN_QUERY_LENGTH) return { results: [] };

    const results = await searchCatalog(q, parseCatalogType(query.tipo ?? null), query.modo === "serie" ? "series" : "work");

    c.header("Cache-Control", "private, max-age=300");

    /* Capa de domínio fora da lista quebraria o next/image na tela: sai sem capa. */
    return { results: results.map((result) => ({ ...result, coverUrl: allowedCoverUrl(result.coverUrl) })) };
  },
});

endpoint(catalogRoutes, {
  method: "get",
  path: "/catalog/covers",
  tags,
  summary: "Capas dos volumes de uma série",
  query: z.object({
    serie: z.string().optional(),
    volumes: z.string().optional().meta({ description: "Números separados por vírgula" }),
    tipo: z.string().optional(),
    nomes: z.string().optional(),
  }),
  response: z.object({ covers: z.record(z.string(), z.string()).meta({ description: "Número do volume → URL da capa" }) }),
  handler: async ({ query, c }) => {
    const name = parseSeriesName(query.serie ?? null);
    const volumes = [
      ...new Set(
        (query.volumes ?? "")
          .split(",")
          .filter((part) => part.trim() !== "")
          .map(parseVolumeNumber)
          .filter((volume): volume is number => volume !== null),
      ),
    ].slice(0, COVERS_PER_REQUEST);

    if (!name || volumes.length === 0) return { covers: {} };

    const covers = await findVolumeCovers(
      name,
      parseCatalogType(query.tipo ?? null),
      volumes,
      parseVolumeNames(query.nomes ?? null),
    );

    c.header("Cache-Control", "private, max-age=300");

    return { covers };
  },
});
