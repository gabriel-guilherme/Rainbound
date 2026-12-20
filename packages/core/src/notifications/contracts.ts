import { z } from "zod";

import { NotificationType } from "../common/enums";
import { dateSchema } from "../common/contracts";
import { AvatarSchema } from "../profile/contracts";

/*
 * Contratos da API das notificações.
 */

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
