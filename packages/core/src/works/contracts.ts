import { z } from "zod";

import { ContentType, ReadingStatus } from "../common/enums";

/*
 * Contratos da API do Explorar.
 */

export const ExploreItemSchema = z
  .object({
    kind: z.enum(["work", "series"]),
    id: z.number().int(),
    title: z.string(),
    creator: z.string().nullable(),
    type: z.enum(ContentType),
    coverUrl: z.string().nullable(),
    totalVolumes: z.number().int().nullable(),
    seriesId: z.number().int().nullable(),
    readers: z.number().int(),
    average: z.number().nullable(),
    raters: z.number().int(),
    trending: z.number().int(),
    wanting: z.number().int(),
    reading: z.number().int(),
    mine: z
      .object({ href: z.string(), label: z.string(), status: z.enum(ReadingStatus).nullable() })
      .nullable()
      .meta({ description: "O exemplar de quem vê (null para visitantes)" }),
  })
  .meta({ id: "ExploreItem" });

export const ExplorePageSchema = z
  .object({ items: z.array(ExploreItemSchema), total: z.number().int() })
  .meta({ id: "ExplorePage" });

export const ShowcaseSchema = z
  .object({
    slides: z.array(z.object({ list: z.string(), item: ExploreItemSchema })),
    rows: z.array(z.object({ list: z.string(), items: z.array(ExploreItemSchema) })),
    shelfTags: z.array(z.object({ key: z.string(), label: z.string(), people: z.number().int() })),
    all: ExplorePageSchema,
  })
  .meta({ id: "ExploreShowcase" });

export const ExploreListSchema = z
  .object({
    list: z.string(),
    shelf: z
      .object({ key: z.string(), label: z.string(), people: z.number().int(), shelfIds: z.array(z.number().int()) })
      .nullable(),
    items: z.array(ExploreItemSchema),
    total: z.number().int(),
  })
  .meta({ id: "ExploreList" });

export const RankingsSchema = z
  .object({
    topRated: z.array(ExploreItemSchema),
    mostRead: z.array(ExploreItemSchema),
    trending: z.array(ExploreItemSchema),
  })
  .meta({ id: "ExploreRankings" });
