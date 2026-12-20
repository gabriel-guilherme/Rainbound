import { AccountStatus, NotificationType } from "@rainbound/db/enums";

import { getAvatar } from "../../profile/avatar";
import { prisma } from "@rainbound/db";
import { activityOwnerFor } from "./activityAccess";
import { COMMENT_PREVIEW, MAX_COMMENT_LENGTH, type ActivityCommentView } from "../activityFormat";
import { notificationsChanged } from "../../notifications/server/events";

/*
 * Comentários nas atividades (ActivityComment), pela chave de
 * activityFormat.ts. Só comenta quem pode ver a atividade
 * (activityOwnerFor). Comentar avisa o dono; respostas são de um nível
 * (responder uma resposta fica no mesmo fio e avisa quem escreveu a
 * respondida); curtidas (ActivityCommentLike) avisam quem escreveu, uma
 * vez por pessoa. Apaga quem escreveu ou o dono da atividade.
 */

const COMMENT_SELECT = {
  id: true,
  body: true,
  createdAt: true,
  userId: true,
  ownerId: true,
  parentId: true,
  user: { select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true } },
  _count: { select: { likes: true, replies: true } },
} as const;

type CommentRow = {
  id: number;
  body: string;
  createdAt: Date;
  userId: string;
  ownerId: string;
  parentId: number | null;
  user: { id: string; name: string; username: string | null; avatarColor: string | null; avatarLetter: string | null };
  _count: { likes: number; replies: number };
};

const VISIBLE_AUTHOR = { user: { status: AccountStatus.APPROVED } };

function toView(row: CommentRow, viewerId: string, liked: Set<number>): ActivityCommentView {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt,
    author: { name: row.user.name, username: row.user.username ?? "", avatar: getAvatar(row.user) },
    canDelete: row.userId === viewerId || row.ownerId === viewerId,
    likes: row._count.likes,
    liked: liked.has(row.id),
    canLike: viewerId !== "" && row.userId !== viewerId,
    parentId: row.parentId,
    replies: [],
    replyCount: row._count.replies,
  };
}

async function likedBy(viewerId: string | null, ids: number[]) {
  if (!viewerId || ids.length === 0) return new Set<number>();

  const rows = await prisma.activityCommentLike.findMany({
    where: { userId: viewerId, commentId: { in: ids } },
    select: { commentId: true },
  });

  return new Set(rows.map((row) => row.commentId));
}

/*
 * Os COMMENT_PREVIEW comentários mais recentes de cada atividade (só os
 * de cima; as respostas abrem pelo "Ver respostas"), do mais antigo ao
 * mais novo, para a prévia embaixo dos itens.
 */
export async function getCommentPreviews(viewerId: string | null, keys: string[]) {
  const recent = await prisma.activityComment.findMany({
    where: { activityKey: { in: keys }, parentId: null, ...VISIBLE_AUTHOR },
    orderBy: { createdAt: "desc" },
    take: keys.length * COMMENT_PREVIEW * 4,
    select: { ...COMMENT_SELECT, activityKey: true },
  });

  const liked = await likedBy(viewerId, recent.map((row) => row.id));
  const previews = new Map<string, ActivityCommentView[]>();

  for (const row of recent) {
    const list = previews.get(row.activityKey) ?? [];

    if (list.length < COMMENT_PREVIEW) {
      list.unshift(toView(row, viewerId ?? "", liked));
      previews.set(row.activityKey, list);
    }
  }

  return previews;
}

/*
 * A conversa inteira de uma atividade: os de cima do mais antigo ao mais
 * novo, cada um com as respostas na mesma ordem. Null se não pode ver.
 */
export async function listActivityComments(viewerId: string | null, key: unknown) {
  const ownerId = viewerId ? await activityOwnerFor(viewerId, key) : null;

  if (!ownerId) return null;

  const rows = await prisma.activityComment.findMany({
    where: { activityKey: key as string, ...VISIBLE_AUTHOR },
    orderBy: { createdAt: "asc" },
    take: 300,
    select: COMMENT_SELECT,
  });

  const liked = await likedBy(viewerId, rows.map((row) => row.id));
  const views = rows.map((row) => toView(row, viewerId ?? "", liked));
  const roots = new Map(views.filter((view) => view.parentId === null).map((view) => [view.id, view]));

  for (const view of views) {
    if (view.parentId !== null) roots.get(view.parentId)?.replies.push(view);
  }

  /* A contagem segue o que aparece (respostas de contas não aprovadas ficam de fora). */
  for (const root of roots.values()) root.replyCount = root.replies.length;

  return [...roots.values()];
}

/* Texto aparado, entre 1 e MAX_COMMENT_LENGTH caracteres; senão null. */
export function parseCommentBody(value: unknown) {
  if (typeof value !== "string") return null;

  const body = value.trim();

  return body.length > 0 && body.length <= MAX_COMMENT_LENGTH ? body : null;
}

function parseCommentId(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

/*
 * Comenta, ou responde `replyToId` (um comentário da mesma atividade).
 * Resposta de resposta vai para o mesmo fio. Avisos: o dono da atividade
 * recebe "comentou"; quem escreveu o respondido, "respondeu" (no lugar
 * do "comentou", se for o dono). Ninguém é avisado do que fez.
 */
export async function addActivityComment(viewerId: string, key: unknown, bodyRaw: unknown, replyToRaw: unknown = null) {
  const body = parseCommentBody(bodyRaw);
  const ownerId = body ? await activityOwnerFor(viewerId, key) : null;

  if (!body || !ownerId) return null;

  const activityKey = key as string;
  const replyToId = parseCommentId(replyToRaw);
  const replyTo = replyToId
    ? await prisma.activityComment.findFirst({
        where: { id: replyToId, activityKey },
        select: { id: true, parentId: true, userId: true },
      })
    : null;

  if (replyToId && !replyTo) return null;

  const row = await prisma.activityComment.create({
    data: { activityKey, userId: viewerId, ownerId, body, parentId: replyTo ? (replyTo.parentId ?? replyTo.id) : null },
    select: COMMENT_SELECT,
  });

  const repliedId = replyTo && replyTo.userId !== viewerId ? replyTo.userId : null;
  const notifications = [
    ...(repliedId ? [{ userId: repliedId, type: NotificationType.REPLY }] : []),
    ...(ownerId !== viewerId && ownerId !== repliedId ? [{ userId: ownerId, type: NotificationType.COMMENT }] : []),
  ];

  if (notifications.length > 0) {
    await prisma.notification.createMany({
      data: notifications.map((item) => ({ ...item, actorId: viewerId, activityKey, commentId: row.id })),
    });
    notificationsChanged(notifications.map((item) => item.userId));
  }

  return toView(row, viewerId, new Set());
}

export async function toggleCommentLike(viewerId: string, idRaw: unknown) {
  const commentId = parseCommentId(idRaw);
  const comment = commentId
    ? await prisma.activityComment.findFirst({
        where: { id: commentId, ...VISIBLE_AUTHOR },
        select: { id: true, userId: true, activityKey: true },
      })
    : null;

  if (!comment || comment.userId === viewerId) return null;
  if (!(await activityOwnerFor(viewerId, comment.activityKey))) return null;

  const where = { commentId_userId: { commentId: comment.id, userId: viewerId } };
  const existing = await prisma.activityCommentLike.findUnique({ where, select: { userId: true } });

  if (existing) {
    await prisma.activityCommentLike.delete({ where });
  } else {
    await prisma.activityCommentLike.create({ data: { commentId: comment.id, userId: viewerId } });

    const notified = await prisma.notification.findFirst({
      where: { userId: comment.userId, actorId: viewerId, type: NotificationType.COMMENT_LIKE, commentId: comment.id },
      select: { id: true },
    });

    if (!notified) {
      await prisma.notification.create({
        data: {
          userId: comment.userId,
          actorId: viewerId,
          type: NotificationType.COMMENT_LIKE,
          activityKey: comment.activityKey,
          commentId: comment.id,
        },
      });
      notificationsChanged([comment.userId]);
    }
  }

  const likes = await prisma.activityCommentLike.count({ where: { commentId: comment.id } });

  return { liked: !existing, likes };
}

/*
 * Apaga quem escreveu ou o dono da atividade; as respostas vão junto.
 * Devolve quantos comentários sumiram (0 se nenhum), para a contagem.
 */
export async function deleteActivityComment(viewerId: string, id: unknown) {
  const commentId = parseCommentId(id);

  if (!commentId) return 0;

  const comment = await prisma.activityComment.findFirst({
    where: { id: commentId, OR: [{ userId: viewerId }, { ownerId: viewerId }] },
    select: { id: true, _count: { select: { replies: true } } },
  });

  if (!comment) return 0;

  await prisma.activityComment.delete({ where: { id: comment.id } });

  return 1 + comment._count.replies;
}
