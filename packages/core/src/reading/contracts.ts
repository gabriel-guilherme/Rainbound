import { z } from "zod";

import { ContentType, FileFormat } from "../common/enums";
import { PreferencesSchema } from "../preferences/contracts";
import { StreakSummarySchema } from "../streak/contracts";

/*
 * Contratos da API da leitura: progresso, marcadores, registro de páginas e
 * capítulos e o pacote offline.
 */

export const BookmarkSchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    locator: z.string(),
    currentPosition: z.number(),
    totalPositions: z.number().nullable(),
    percentage: z.number(),
  })
  .meta({ id: "Bookmark" });

export const ReaderProgressSchema = z.object({
  currentPosition: z.number(),
  totalPositions: z.number(),
  percentage: z.number(),
  locator: z.string(),
});

export const OfflinePackageSchema = z
  .object({
    id: z.number().int(),
    title: z.string(),
    format: z.enum(FileFormat),
    type: z.enum(ContentType),
    fileUrl: z.string().meta({ description: "URL assinada do arquivo (vale 1 hora)" }),
    fileSize: z.number().int().nullable(),
    coverUrl: z.string().nullable(),
    progress: ReaderProgressSchema.nullable(),
    bookmarks: z.array(BookmarkSchema),
    preferences: PreferencesSchema.nullable().meta({ description: "Preferências do leitor" }),
    streak: StreakSummarySchema,
  })
  .meta({ id: "OfflinePackage" });

export const ManualProgressSchema = z
  .discriminatedUnion("mode", [
    z.object({ mode: z.literal("page"), page: z.number(), pageCount: z.number() }),
    z.object({ mode: z.literal("percent"), percentage: z.number() }),
  ])
  .meta({ id: "ManualProgress" });

export const ChapterInputSchema = z.object({ chapter: z.number() }).meta({ id: "ChapterInput" });

export const ChapterReleaseSchema = z
  .object({
    releaseStatus: z.string().nullable(),
    releaseWeekday: z.union([z.number(), z.string()]).nullable(),
    latestChapter: z.union([z.number(), z.string()]).nullable(),
  })
  .meta({ id: "ChapterRelease" });

/* Leitor: progresso, marcadores, meta diária e tempo de leitura. */

export const ProgressDataSchema = z
  .object({
    currentPosition: z.number(),
    totalPositions: z.number(),
    percentage: z.number(),
    locator: z.string().nullable().optional(),
  })
  .meta({ id: "ProgressData" });

export const BookmarkInputSchema = z
  .object({ name: z.string(), position: ProgressDataSchema })
  .meta({ id: "BookmarkInput" });

export const BookmarkRenameSchema = z.object({ name: z.string() }).meta({ id: "BookmarkRename" });

export const BookmarkParamsSchema = z.object({
  id: z.coerce.number().int().positive().meta({ param: { name: "id", in: "path" } }),
  bookmarkId: z.coerce.number().int().positive().meta({ param: { name: "bookmarkId", in: "path" } }),
});
