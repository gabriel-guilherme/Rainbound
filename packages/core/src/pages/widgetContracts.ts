import { z } from "zod";

import { ContentType, ReadingStatus } from "../common/enums";
import { SpineBookSchema } from "../books/contracts";
import { dateSchema } from "../common/contracts";
import { AvatarSchema } from "../profile/contracts";
import { ActivityEventSchema, ActivitySocialSchema } from "../social/contracts";
import { StreakDaySchema, StreakSummarySchema } from "../streak/contracts";

/*
 * Dados de cada widget (GET /v1/users/{userId}/widgets/{widget}), na forma
 * dos carregadores de core/pages/server/widgets. A rota confere cada
 * carregador contra o schema do seu widget na compilação.
 */

const books = z.array(SpineBookSchema);

const reading = z.object({ summary: StreakSummarySchema, days: z.array(StreakDaySchema) });

const AgendaDaySchema = z.object({ weekday: z.number().int(), label: z.string(), isToday: z.boolean(), books });

export const WIDGET_DATA_SCHEMAS = {
  activity: reading,
  agenda: z.object({ hasBooks: z.boolean(), days: z.array(AgendaDaySchema), withBooks: z.array(AgendaDaySchema) }),
  authors: z.object({ top: z.array(z.object({ name: z.string(), count: z.number().int() })) }),
  chapters: z.object({
    hasBooks: z.boolean(),
    behind: z.array(z.object({ book: SpineBookSchema })),
    upcoming: z.array(
      z.object({
        book: z.object({ id: z.number().int(), title: z.string(), releaseWeekday: z.number().int() }),
        inDays: z.number().int(),
      }),
    ),
    total: z.number().int(),
  }),
  favorites: z.object({
    favorites: z.array(SpineBookSchema.extend({ rating: z.number().int() })),
    counts: z.array(z.object({ stars: z.number().int(), count: z.number().int() })),
  }),
  feed: z.object({
    events: z.array(ActivityEventSchema),
    social: z.record(z.string(), ActivitySocialSchema),
    canInteract: z.boolean(),
  }),
  friends: z.object({
    people: z.array(z.object({ id: z.string(), name: z.string(), username: z.string(), avatar: AvatarSchema, books })),
  }),
  highlights: z.object({
    notes: z.array(z.object({ id: z.number().int(), text: z.string(), location: z.string().nullable(), book: SpineBookSchema })),
  }),
  missing: z.object({
    series: z.array(
      z.object({
        id: z.number().int(),
        name: z.string(),
        missing: z.array(z.number()),
        slots: z.array(
          z.discriminatedUnion("kind", [
            z.object({ kind: z.literal("book"), book: SpineBookSchema }),
            z.object({ kind: z.literal("gap"), volume: z.number() }),
          ]),
        ),
        coverUrl: z.string().nullable(),
      }),
    ),
  }),
  nearly: z.object({ nearly: books }),
  notes: z.object({
    notes: z.array(
      z.object({ id: z.number().int(), text: z.string(), location: z.string().nullable(), createdAt: dateSchema, book: SpineBookSchema }),
    ),
  }),
  onthisday: z.object({
    shown: z.array(
      z.object({ book: SpineBookSchema, verb: z.enum(["started", "finished"]), yearsAgo: z.number().int(), date: z.string() }),
    ),
    isExactDay: z.boolean(),
  }),
  queue: z.object({ queue: z.array(SpineBookSchema.extend({ description: z.string().nullable() })), total: z.number().int() }),
  reactions: z.object({
    top: z.array(z.tuple([z.string(), z.object({ likes: z.number().int(), comments: z.number().int() })])),
    labels: z.record(z.string(), z.string()),
    latest: z.array(
      z.object({
        id: z.number().int(),
        userId: z.string(),
        activityKey: z.string(),
        body: z.string(),
        user: z.object({ id: z.string(), name: z.string(), avatarColor: z.string().nullable(), avatarLetter: z.string().nullable() }),
      }),
    ),
    numbers: z.array(z.object({ label: z.string(), value: z.number() })),
  }),
  reading: z.object({ currentlyReading: books }),
  recent: z.object({ recentlyAdded: z.array(SpineBookSchema.extend({ createdAt: dateSchema })) }),
  records: z.object({
    records: z.object({
      totalSeconds: z.number(),
      daysRead: z.number().int(),
      bestDay: z.object({ date: z.string(), seconds: z.number() }).nullable(),
      averageSeconds: z.number(),
      favoriteWeekday: z.number().int().nullable(),
      bestStreak: z.number().int(),
    }),
  }),
  series: z.object({
    series: z.array(
      z.object({
        id: z.number().int(),
        name: z.string(),
        href: z.string().nullable(),
        read: z.number().int(),
        total: z.number().int(),
        totalKnown: z.boolean(),
        next: SpineBookSchema.nullable(),
        volumes: books,
      }),
    ),
  }),
  shelves: z.object({
    shelves: z.array(z.object({ id: z.number().int(), name: z.string(), color: z.string(), count: z.number().int(), books })),
  }),
  stalled: z.object({ shown: z.array(SpineBookSchema.extend({ days: z.number().int() })) }),
  status: z.object({ total: z.number().int(), stats: z.array(z.object({ status: z.enum(ReadingStatus), count: z.number().int() })) }),
  streak: z.object({ summary: StreakSummarySchema }),
  suggestions: z.object({
    items: z.array(
      z.object({
        kind: z.enum(["work", "series"]),
        id: z.number().int(),
        title: z.string(),
        creator: z.string().nullable(),
        type: z.enum(ContentType),
        coverUrl: z.string().nullable(),
        totalVolumes: z.number().int().nullable(),
        seriesId: z.number().int().nullable(),
        shared: z.number().int(),
      }),
    ),
    hasSources: z.boolean(),
  }),
  types: z.object({ stats: z.array(z.object({ type: z.enum(ContentType), total: z.number().int(), read: z.number().int() })) }),
  week: reading,
  year: z.object({
    year: z.object({
      year: z.number().int(),
      months: z.array(z.number().int()),
      currentMonth: z.number().int(),
      books,
      pages: z.number(),
      averageDays: z.number().nullable(),
    }),
  }),
} as const;

export type WidgetDataId = keyof typeof WIDGET_DATA_SCHEMAS;

/* Os dados de um widget como o cliente recebe (datas já como Date). */
export type WidgetData<W extends WidgetDataId> = z.output<(typeof WIDGET_DATA_SCHEMAS)[W]>;

/* A resposta da rota: um dos widgets (para o OpenAPI e a conferência em desenvolvimento). */
export const WidgetDataSchema = z
  .union(Object.values(WIDGET_DATA_SCHEMAS) as unknown as [z.ZodType, z.ZodType, ...z.ZodType[]])
  .meta({ id: "WidgetData" });
