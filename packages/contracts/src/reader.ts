import { z } from "zod";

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

export const DailyGoalSchema = z.object({ minutes: z.number().int() }).meta({ id: "DailyGoal" });

export const ReadingTimeSchema = z
  .object({ timeZone: z.string(), entries: z.array(z.unknown()) })
  .meta({ id: "ReadingTime" });
