import { z } from "zod";

/* Séries da estante (/v1/series) e prateleiras (/v1/shelves). */

export const FormFieldsSchema = z
  .record(z.string(), z.any())
  .meta({ id: "FormFields", description: "Campos do formulário do site (multipart), conferidos pelo core" });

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

export const ShelfInputSchema = z
  .object({
    name: z.string(),
    description: z.string().optional(),
    color: z.string(),
    bookIds: z.array(z.number().int()),
  })
  .meta({ id: "ShelfInput" });

export const BookShelvesSchema = z.object({ shelfIds: z.array(z.number().int()) }).meta({ id: "BookShelves" });

export type CreatedSeries = z.infer<typeof CreatedSeriesSchema>;
