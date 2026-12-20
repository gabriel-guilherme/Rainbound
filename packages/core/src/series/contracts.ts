import { z } from "zod";

import { ContentType } from "../common/enums";
import { SpineBookSchema } from "../books/contracts";

/*
 * Contratos da API das séries: a série na estante, o próximo volume,
 * cadastro em lote e edição.
 */

export const SeriesSummarySchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    creator: z.string().nullable(),
    type: z.enum(ContentType),
    totalVolumes: z.number().int().nullable(),
    volumes: z.array(SpineBookSchema),
    read: z.number().int(),
    reading: z.number().int(),
  })
  .meta({ id: "SeriesSummary" });

/* Uma série da pessoa na aba Séries da estante (GET /v1/series). */
export type SeriesSummary = z.output<typeof SeriesSummarySchema>;

/* O próximo volume da série depois de terminar um (o da estante, ou o que falta cadastrar). */
export const NextVolumeSchema = z
  .object({
    series: z.object({ id: z.number().int(), name: z.string() }),
    volumeNumber: z.number(),
    choice: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("missing"), volumeNumber: z.number() }),
      z.object({ kind: z.literal("complete") }),
      z.object({ kind: z.literal("caughtUp") }),
      z.object({
        kind: z.literal("book"),
        volumeNumber: z.number(),
        book: z.object({ id: z.number().int(), title: z.string(), coverUrl: z.string().nullable(), hasFile: z.boolean() }),
      }),
    ]),
  })
  .meta({ id: "NextVolume" });

export const CreatedSeriesSchema = z
  .object({
    seriesId: z.number().int(),
    firstBookId: z.number().int().nullable().meta({ description: "Primeiro volume criado (para completar um por um)" }),
    volumes: z.string().meta({ description: "Volumes do lote, codificados (edição em sequência)" }),
  })
  .meta({ id: "CreatedSeries" });

export const UpdateSeriesSchema = z
  .object({
    name: z.string(),
    creator: z.string(),
    type: z.string(),
    totalVolumes: z.union([z.string(), z.number()]).nullable().optional(),
    renameVolumes: z.boolean().optional(),
  })
  .meta({ id: "UpdateSeries" });

export const DeleteSeriesQuerySchema = z.object({ withVolumes: z.stringbool().optional() });

export const BatchRefSchema = z.object({
  bookId: z.number().int(),
  seriesId: z.number().int(),
  volumes: z.string(),
});

export const BatchStepSchema = z
  .object({
    seriesId: z.number().int().nullable(),
    nextBookId: z.number().int().nullable(),
    volumes: z.string(),
  })
  .meta({ id: "BatchStep" });

export const ReplaceBatchSchema = z
  .object({ batch: BatchRefSchema, pickedId: z.number().int() })
  .meta({ id: "ReplaceBatchVolume" });

export const VolumeCoversSchema = z
  .object({ entries: z.array(z.object({ bookId: z.number().int(), coverUrl: z.string() })) })
  .meta({ id: "VolumeCovers" });

export const AddBooksToSeriesSchema = z
  .object({ entries: z.array(z.object({ bookId: z.number().int(), volume: z.unknown() })) })
  .meta({ id: "AddBooksToSeries" });

export const BookSeriesSchema = z
  .object({ seriesId: z.number().int().nullable(), volume: z.unknown() })
  .meta({ id: "BookSeries" });

export type CreatedSeries = z.infer<typeof CreatedSeriesSchema>;
