import { NotificationType } from "@rainbound/db/enums";

import { prisma } from "@rainbound/db";
import { activityOwnerFor } from "./activityAccess";
import { getCommentPreviews } from "./activityComments";
import { NO_SOCIAL, type ActivitySocial } from "../activityFormat";
import { notificationsChanged } from "../../notifications/server/events";

/*
 * Curtidas nas atividades (ActivityLike) e o resumo social dos itens
 * (contagens, "já curti" e a prévia dos comentários), pela chave de
 * activityFormat.ts. Só curte quem pode ver a atividade
 * (activityAccess.ts), e ninguém a própria; uma curtida avisa o dono uma
 * vez por pessoa e atividade. Os comentários ficam em activityComments.ts.
 */

/*
 * Contagens, "já curti" e os comentários mais recentes de várias
 * atividades, para quem vê (as chaves vêm de atividades que ele já vê).
 * A prévia traz só os de cima (sem as respostas, que abrem pelo
 * "Ver respostas"); a contagem soma as respostas.
 */
export async function getActivitySocial(
  viewerId: string | null,
  keys: string[],
): Promise<Record<string, ActivitySocial>> {
  const unique = [...new Set(keys)];

  if (unique.length === 0) return {};

  const [likes, comments, mine, previews] = await Promise.all([
    prisma.activityLike.groupBy({
      by: ["activityKey"],
      where: { activityKey: { in: unique } },
      _count: { _all: true },
    }),
    prisma.activityComment.groupBy({
      by: ["activityKey"],
      where: { activityKey: { in: unique } },
      _count: { _all: true },
    }),
    viewerId
      ? prisma.activityLike.findMany({
          where: { activityKey: { in: unique }, userId: viewerId },
          select: { activityKey: true },
        })
      : [],
    getCommentPreviews(viewerId, unique),
  ]);

  const likeCount = new Map(likes.map((row) => [row.activityKey, row._count._all]));
  const commentCount = new Map(comments.map((row) => [row.activityKey, row._count._all]));
  const liked = new Set(mine.map((row) => row.activityKey));

  return Object.fromEntries(
    unique.map((key) => [
      key,
      {
        ...NO_SOCIAL,
        likes: likeCount.get(key) ?? 0,
        comments: commentCount.get(key) ?? 0,
        liked: liked.has(key),
        preview: previews.get(key) ?? [],
      },
    ]),
  );
}

/* Curte ou descurte. A própria atividade não se curte. */
export async function toggleActivityLike(viewerId: string, key: unknown) {
  const ownerId = await activityOwnerFor(viewerId, key);

  if (!ownerId || ownerId === viewerId) return null;

  const activityKey = key as string;
  const where = { activityKey_userId: { activityKey, userId: viewerId } };
  const existing = await prisma.activityLike.findUnique({ where, select: { userId: true } });

  if (existing) {
    await prisma.activityLike.delete({ where });
  } else {
    await prisma.activityLike.create({ data: { activityKey, userId: viewerId, ownerId } });

    /* Curtir, descurtir e curtir de novo não avisa outra vez. */
    const notified = await prisma.notification.findFirst({
      where: { userId: ownerId, actorId: viewerId, type: NotificationType.LIKE, activityKey },
      select: { id: true },
    });

    if (!notified) {
      await prisma.notification.create({
        data: { userId: ownerId, actorId: viewerId, type: NotificationType.LIKE, activityKey },
      });
      notificationsChanged([ownerId]);
    }
  }

  const likes = await prisma.activityLike.count({ where: { activityKey } });

  return { liked: !existing, likes };
}

/* Curtidas e comentários de um livro apagado (as chaves "started:" e "finished:" dele). */
export async function deleteBookActivitySocial(bookId: number) {
  const keys = [`started:${bookId}`, `finished:${bookId}`];

  await Promise.all([
    prisma.activityLike.deleteMany({ where: { activityKey: { in: keys } } }),
    prisma.activityComment.deleteMany({ where: { activityKey: { in: keys } } }),
    prisma.notification.deleteMany({ where: { activityKey: { in: keys } } }),
  ]);
}
