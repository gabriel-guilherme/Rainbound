import { z } from "zod";

import { dateSchema } from "../common/contracts";
import { AvatarSchema } from "../profile/contracts";

/*
 * Contratos da API da parte social: atividade, curtidas, comentários, feed e
 * pessoas.
 */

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
