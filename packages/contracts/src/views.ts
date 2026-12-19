import { z } from "zod";

import { ReadingStatus } from "@rainbound/core/common/enums";

import { BookSchema, ReadingProgressSchema } from "./books";
import { dateSchema } from "./common";
import { NextVolumeSchema, ShelfSummarySchema, SpineBookSchema, StreakSummarySchema } from "./resources";

/*
 * Dados de páginas que o app também usa: o Início, a estante e a página do
 * livro (rotas em apps/api/src/routes/views.ts). Mesma forma do core
 * (core/views), conferida na compilação pelo endpoint().
 */

/* As escolhas da estante salvas na conta (core/preferences/library.ts). */
export const LibraryPreferencesSchema = z
  .object({
    view: z.enum(["spines", "covers"]),
    sort: z.enum(["added_desc", "added_asc", "title_asc", "title_desc", "progress_desc", "progress_asc"]),
    shelves: z.boolean(),
    shelfLayout: z.object({ order: z.array(z.string()), collapsed: z.array(z.string()) }),
    hideSeries: z.boolean(),
    status: z.enum(ReadingStatus).nullable(),
  })
  .meta({ id: "LibraryPreferences" });

const ShelfWithCountSchema = ShelfSummarySchema.extend({ count: z.number().int() });

export const HomeDataSchema = z
  .object({
    thoughts: z.array(z.object({ title: z.string(), note: z.string() })),
    recent: z.array(SpineBookSchema),
    continueReading: z
      .object({
        id: z.number().int(),
        title: z.string(),
        filePath: z.string().nullable(),
        coverUrl: z.string().nullable(),
        progress: z
          .object({
            currentPosition: z.number().int(),
            totalPositions: z.number().int().nullable(),
            percentage: z.number(),
            locator: z.string().nullable(),
          })
          .nullable(),
      })
      .nullable(),
    streak: StreakSummarySchema,
    /* Só o que o Início usa; o resto das preferências passa sem conferência. */
    preferences: z.looseObject({ seenWidgetNews: z.string().nullable() }),
  })
  .meta({ id: "HomeData" });

export const LibraryContextSchema = z
  .object({
    library: LibraryPreferencesSchema,
    shelves: z.array(ShelfWithCountSchema),
    seriesCount: z.number().int(),
    typeCounts: z.record(z.string(), z.number().int()),
  })
  .meta({ id: "LibraryContext" });

const VolumeLinkSchema = z.object({ href: z.string(), volumeNumber: z.number().nullable() });

export const BookPageSchema = z
  .object({
    book: BookSchema.extend({
      series: z.object({ id: z.number().int(), name: z.string(), spineColor: z.string().nullable() }).nullable(),
      notes: z.array(
        z.object({
          id: z.number().int(),
          text: z.string(),
          location: z.string().nullable(),
          featuredPosition: z.number().int().nullable(),
          createdAt: dateSchema,
          updatedAt: dateSchema,
        }),
      ),
      progress: ReadingProgressSchema.nullable(),
    }),
    shelves: z.array(ShelfWithCountSchema),
    bookShelfIds: z.array(z.number().int()),
    /* Navegação do cadastro em lote de volumes (só no site). */
    batchNav: z
      .object({
        bookId: z.number().int(),
        seriesId: z.number().int(),
        seriesName: z.string(),
        volumes: z.string(),
        volumeNumber: z.number().nullable(),
        position: z.number().int(),
        total: z.number().int(),
        previous: VolumeLinkSchema.nullable(),
        next: VolumeLinkSchema.nullable(),
      })
      .nullable(),
    nextVolume: NextVolumeSchema.nullable(),
  })
  .meta({ id: "BookPage" });

export type HomeData = z.output<typeof HomeDataSchema>;
export type LibraryContext = z.output<typeof LibraryContextSchema>;
export type BookPageData = z.output<typeof BookPageSchema>;
