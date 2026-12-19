import { z } from "zod";

import { ContentType, FileFormat, NotificationType, ReadingStatus } from "@rainbound/core/common/enums";

import { dateSchema } from "./common";

/*
 * Recursos que aparecem em várias respostas da API (lombada de livro,
 * sequência, atividade, pessoas, notificações, itens do Explorar). Mesma
 * forma dos tipos do core: a API confere o retorno contra estes schemas na
 * compilação (endpoint.ts) e, em desenvolvimento, a cada resposta.
 */

export const AvatarSchema = z
  .object({
    colorId: z.string(),
    background: z.string(),
    foreground: z.string(),
    letter: z.string(),
  })
  .meta({ id: "Avatar" });

/* Livro como lombada ou cartão (estante, widgets, séries). */
export const SpineBookSchema = z
  .object({
    id: z.number().int(),
    title: z.string(),
    creator: z.string().nullable(),
    type: z.enum(ContentType),
    format: z.enum(FileFormat).nullable(),
    status: z.enum(ReadingStatus),
    coverUrl: z.string().nullable(),
    hasFile: z.boolean(),
    pageCount: z.number().int().nullable(),
    percentage: z.number(),
    currentPosition: z.number().int(),
    totalPositions: z.number().int().nullable(),
    readPages: z.object({ current: z.number(), total: z.number() }).nullable(),
    seriesId: z.number().int().nullable(),
    seriesName: z.string().nullable(),
    volumeNumber: z.number().nullable(),
    chapter: z.number().nullable(),
    newChapters: z.number(),
    spineColor: z.string().nullable(),
  })
  .meta({ id: "SpineBook" });

export const StreakDaySchema = z
  .object({ date: z.string(), seconds: z.number(), met: z.boolean() })
  .meta({ id: "StreakDay" });

export const StreakSummarySchema = z
  .object({
    today: z.string().meta({ description: "AAAA-MM-DD no fuso usado" }),
    todaySeconds: z.number(),
    goalMinutes: z.number(),
    metToday: z.boolean(),
    current: z.number().int(),
    best: z.number().int(),
    week: z.array(StreakDaySchema),
    generatedAt: z.number(),
  })
  .meta({ id: "StreakSummary" });

export const ShelfSummarySchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().nullable(),
    color: z.string(),
  })
  .meta({ id: "ShelfSummary" });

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

/* Preferências da conta (leitor, estante, aparência, tutoriais): o formato fica em core/preferences. */
export const PreferencesSchema = z
  .record(z.string(), z.unknown())
  .meta({ id: "Preferences", description: "Formato em packages/core/src/preferences/rules.ts" });

/* ---- Atividade ---- */

const ActivitySeriesSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  workSeriesId: z.number().int().nullable(),
});

const eventBase = { userId: z.string(), at: dateSchema };

export const ActivityEventSchema = z
  .discriminatedUnion("kind", [
    z.object({
      ...eventBase,
      kind: z.literal("started"),
      bookId: z.number().int(),
      title: z.string(),
      coverUrl: z.string().nullable(),
      series: ActivitySeriesSchema.nullable(),
      volumeNumber: z.number().nullable(),
    }),
    z.object({
      ...eventBase,
      kind: z.literal("finished"),
      bookId: z.number().int(),
      title: z.string(),
      coverUrl: z.string().nullable(),
      rating: z.number().int().nullable(),
      series: ActivitySeriesSchema.nullable(),
      volumeNumber: z.number().nullable(),
      completesSeries: z.boolean(),
    }),
    z.object({
      ...eventBase,
      kind: z.literal("volumes"),
      verb: z.enum(["started", "finished"]),
      series: ActivitySeriesSchema,
      count: z.number().int(),
      range: z.tuple([z.number(), z.number()]).nullable(),
      covers: z.array(z.object({ bookId: z.number().int(), coverUrl: z.string().nullable() })),
      completesSeries: z.boolean(),
      firstAt: dateSchema,
      oldestBookId: z.number().int(),
    }),
    z.object({ ...eventBase, kind: z.literal("streak"), days: z.number().int() }),
  ])
  .meta({ id: "ActivityEvent" });

const commentFields = {
  id: z.number().int(),
  body: z.string(),
  createdAt: dateSchema,
  author: z.object({ name: z.string(), username: z.string(), avatar: AvatarSchema }),
  canDelete: z.boolean(),
  likes: z.number().int(),
  liked: z.boolean(),
  canLike: z.boolean(),
  parentId: z.number().int().nullable(),
  replyCount: z.number().int(),
};

type ActivityCommentShape = typeof commentFields & { readonly replies: z.ZodArray<z.ZodObject<ActivityCommentShape>> };

/* Respostas têm um nível só (as de uma resposta ficam no mesmo fio): `replies` de uma resposta vem vazio. */
export const ActivityCommentSchema: z.ZodObject<ActivityCommentShape> = z
  .object({
    ...commentFields,
    get replies() {
      return z.array(ActivityCommentSchema);
    },
  })
  .meta({ id: "ActivityComment" });

export const ActivitySocialSchema = z
  .object({
    likes: z.number().int(),
    liked: z.boolean(),
    comments: z.number().int(),
    preview: z.array(ActivityCommentSchema).meta({ description: "Os comentários mais recentes" }),
  })
  .meta({ id: "ActivitySocial" });

export const LikeResultSchema = z
  .object({ liked: z.boolean(), likes: z.number().int() })
  .meta({ id: "LikeResult" });

const ActivityPersonSchema = z.object({ name: z.string(), username: z.string(), avatar: AvatarSchema });

export const FeedPageSchema = z
  .object({
    followingCount: z.number().int(),
    items: z.array(z.object({ event: ActivityEventSchema, person: ActivityPersonSchema, social: ActivitySocialSchema })),
    nextCursor: z.string().nullable().meta({ description: "Passe em ?before= para a próxima página" }),
  })
  .meta({ id: "FeedPage" });

/* ---- Pessoas e notificações ---- */

export const FollowPersonSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    username: z.string(),
    displayUsername: z.string(),
    avatar: AvatarSchema,
    viewerFollows: z.boolean(),
  })
  .meta({ id: "Person" });

export const PeoplePageSchema = z
  .object({
    people: z.array(FollowPersonSchema),
    nextOffset: z.number().int().nullable(),
  })
  .meta({ id: "PeoplePage" });

export const NotificationGroupSchema = z
  .object({
    key: z.string(),
    type: z.enum(NotificationType),
    day: z.string(),
    activityKey: z.string().nullable(),
    commentId: z.number().int().nullable(),
    actors: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        username: z.string(),
        avatar: AvatarSchema,
        followedBack: z.boolean(),
      }),
    ),
    total: z.number().int(),
    latestAt: dateSchema,
    unread: z.boolean(),
  })
  .meta({ id: "NotificationGroup" });

export const NotificationPageSchema = z
  .object({ groups: z.array(NotificationGroupSchema), nextCursor: z.string().nullable() })
  .meta({ id: "NotificationPage" });

/* Uma linha de notificações (um grupo do mesmo tipo, dia e atividade) e uma página delas. */
export type NotificationGroup = z.output<typeof NotificationGroupSchema>;
export type NotificationPage = z.output<typeof NotificationPageSchema>;

/* ---- Explorar ---- */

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

/* ---- Leitor ---- */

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

/* ---- Conta ---- */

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

/* ---- Séries e catálogo ---- */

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
