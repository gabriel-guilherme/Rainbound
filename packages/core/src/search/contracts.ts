import { z } from "zod";

/*
 * Contratos da API da busca nos catálogos.
 */

export const CatalogResultSchema = z
  .object({
    id: z.string(),
    source: z.enum(["openlibrary", "anilist", "metron"]),
    title: z.string(),
    creator: z.string().nullable(),
    year: z.number().int().nullable(),
    coverUrl: z.string().nullable(),
    pageCount: z.number().int().nullable(),
    seriesName: z.string().nullable(),
    totalVolumes: z.number().int().nullable(),
    sourceKey: z.string().nullable().meta({ description: "Id da obra ou série no Explorar (manda no cadastro)" }),
  })
  .meta({ id: "CatalogResult" });
