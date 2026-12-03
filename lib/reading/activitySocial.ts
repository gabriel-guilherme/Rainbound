import { AccountStatus, NotificationType } from "@/generated/prisma/enums";

import { visibleBooksFor } from "../books/privacy";
import { getAvatar } from "../profile/avatar";
import { prisma } from "../services/prisma";
import { dateKeyToUtc } from "../streak/rules";
import {
  COMMENT_PREVIEW,
  MAX_COMMENT_LENGTH,
  NO_SOCIAL,
  parseActivityKey,
  type ActivityCommentView,
  type ActivitySocial,
} from "./activityFormat";

/*
 * Curtidas e comentários nas atividades (ActivityLike, ActivityComment),
 * pela chave de activityFormat.ts. Só interage quem pode ver a atividade:
 * a própria, ou a de um perfil público de conta aprovada com livro não
 * privado (as mesmas regras do widget e da aba Atividade). Curtir e
 * comentar avisam o dono (uma curtida avisa uma vez por pessoa e atividade).
 */

export async function activityOwnerFor(viewerId: string, key: unknown): Promise<string | null> {
  const parsed = parseActivityKey(key);

  if (!parsed) return null;

  let ownerId: string | null;

  if (parsed.kind === "streak") {
    const day = await prisma.readingDay.findFirst({
      where: { userId: parsed.userId, date: dateKeyToUtc(parsed.date), goalMet: true },
      select: { userId: true },
    });

    ownerId = day?.userId ?? null;
  } else {
    const book = await prisma.book.findFirst({
      where: {
        id: parsed.bookId,
        ...(parsed.kind === "started" ? { startedAt: { not: null } } : { finishedAt: { not: null } }),
        ...visibleBooksFor(viewerId),
      },
      select: { userId: true },
    });

    ownerId = book?.userId ?? null;
  }

  if (!ownerId || ownerId === viewerId) return ownerId;

  const owner = await prisma.user.findFirst({
    where: { id: ownerId, status: AccountStatus.APPROVED, isProfilePublic: true },
    select: { id: true },
  });

  return owner ? ownerId : null;
}

/*
 * Contagens, "já curti" e os comentários mais recentes de várias
 * atividades, para quem vê (as chaves vêm de atividades que ele já vê).
 */
export async function getActivitySocial(
  viewerId: string | null,
  keys: string[],
): Promise<Record<string, ActivitySocial>> {
  const unique = [...new Set(keys)];

  if (unique.length === 0) return {};

  const [likes, comments, mine, recent] = await Promise.all([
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
    /* Os mais novos primeiro; cada atividade fica com os COMMENT_PREVIEW dela. */
    prisma.activityComment.findMany({
      where: { activityKey: { in: unique }, user: { status: AccountStatus.APPROVED } },
      orderBy: { createdAt: "desc" },
      take: unique.length * COMMENT_PREVIEW * 4,
      select: { ...COMMENT_SELECT, activityKey: true },
    }),
  ]);

  const previews = new Map<string, ActivityCommentView[]>();

  for (const row of recent) {
    const list = previews.get(row.activityKey) ?? [];

    if (list.length < COMMENT_PREVIEW) {
      list.unshift(toView(row, viewerId ?? ""));
      previews.set(row.activityKey, list);
    }
  }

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
    }
  }

  const likes = await prisma.activityLike.count({ where: { activityKey } });

  return { liked: !existing, likes };
}

const COMMENT_SELECT = {
  id: true,
  body: true,
  createdAt: true,
  userId: true,
  ownerId: true,
  user: { select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true } },
} as const;

type CommentRow = {
  id: number;
  body: string;
  createdAt: Date;
  userId: string;
  ownerId: string;
  user: { id: string; name: string; username: string | null; avatarColor: string | null; avatarLetter: string | null };
};

function toView(row: CommentRow, viewerId: string): ActivityCommentView {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt,
    author: { name: row.user.name, username: row.user.username ?? "", avatar: getAvatar(row.user) },
    canDelete: row.userId === viewerId || row.ownerId === viewerId,
  };
}

/* Comentários de uma atividade, do mais antigo ao mais novo; null se não pode ver. */
export async function listActivityComments(viewerId: string, key: unknown) {
  const ownerId = await activityOwnerFor(viewerId, key);

  if (!ownerId) return null;

  const rows = await prisma.activityComment.findMany({
    where: {
      activityKey: key as string,
      user: { status: AccountStatus.APPROVED },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
    select: COMMENT_SELECT,
  });

  return rows.map((row) => toView(row, viewerId));
}

/* Texto aparado, entre 1 e MAX_COMMENT_LENGTH caracteres; senão null. */
export function parseCommentBody(value: unknown) {
  if (typeof value !== "string") return null;

  const body = value.trim();

  return body.length > 0 && body.length <= MAX_COMMENT_LENGTH ? body : null;
}

export async function addActivityComment(viewerId: string, key: unknown, bodyRaw: unknown) {
  const body = parseCommentBody(bodyRaw);
  const ownerId = body ? await activityOwnerFor(viewerId, key) : null;

  if (!body || !ownerId) return null;

  const activityKey = key as string;
  const row = await prisma.activityComment.create({
    data: { activityKey, userId: viewerId, ownerId, body },
    select: COMMENT_SELECT,
  });

  if (ownerId !== viewerId) {
    await prisma.notification.create({
      data: { userId: ownerId, actorId: viewerId, type: NotificationType.COMMENT, activityKey },
    });
  }

  return toView(row, viewerId);
}

/* Apaga quem escreveu ou o dono da atividade. */
export async function deleteActivityComment(viewerId: string, id: unknown) {
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return false;

  const { count } = await prisma.activityComment.deleteMany({
    where: { id, OR: [{ userId: viewerId }, { ownerId: viewerId }] },
  });

  return count > 0;
}

/* Curtidas e comentários de um livro apagado (as chaves "started:" e "finished:" dele). */
export async function deleteBookActivitySocial(bookId: number) {
  const keys = [`started:${bookId}`, `finished:${bookId}`];

  await Promise.all([
    prisma.activityLike.deleteMany({ where: { activityKey: { in: keys } } }),
    prisma.activityComment.deleteMany({ where: { activityKey: { in: keys } } }),
  ]);
}
