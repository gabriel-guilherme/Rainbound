import { z } from "zod";

import { BookSchema, ReadingProgressSchema, SpineBookSchema } from "../books/contracts";
import { dateSchema } from "../common/contracts";
import { LibraryPreferencesSchema, PreferencesSchema } from "../preferences/contracts";
import { AvatarSchema } from "../profile/contracts";
import { BookmarkSchema } from "../reading/contracts";
import { NextVolumeSchema } from "../series/contracts";
import { ShelfSummarySchema } from "../shelves/contracts";
import { StreakSummarySchema } from "../streak/contracts";

/*
 * Dados de páginas que o app também usa: o Início, a estante e a página do
 * livro (rotas em apps/api/src/routes/views.ts), na forma de
 * core/pages/server.
 */

/* Resumo da conta para o menu e a navegação (nome, avatar, preferências, avisos). */
export const AccountSummarySchema = z
  .object({
    name: z.string(),
    profileUsername: z.string().nullable(),
    avatar: AvatarSchema,
    preferences: PreferencesSchema,
    termsVersion: z.string().nullable(),
    isAdmin: z.boolean(),
    adminPending: z.number().int(),
    unreadNotifications: z.number().int(),
  })
  .meta({ id: "AccountSummary" });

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

/* O leitor: o livro (com o progresso e os marcadores), a URL do arquivo, a sequência, as preferências e o próximo volume da série. */
export const ReaderViewSchema = z
  .object({
    book: BookSchema.extend({ progress: ReadingProgressSchema.nullable(), bookmarks: z.array(BookmarkSchema) }),
    url: z.string().meta({ description: "URL assinada do arquivo (vale 1 hora)" }),
    streak: StreakSummarySchema,
    preferences: PreferencesSchema,
    nextVolume: NextVolumeSchema.nullable(),
  })
  .meta({ id: "ReaderView" });

export type ReaderView = z.infer<typeof ReaderViewSchema>;
