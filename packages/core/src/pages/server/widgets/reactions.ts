import { prisma } from "@rainbound/db";

import { parseActivityKey } from "../../../social/activityFormat";
import type { WidgetDataProps } from "../../../widgets/types";

const DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const streakDayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

/* O que a atividade de `ownerId` recebeu de outras pessoas nos últimos DAYS dias. */
async function getReactions(ownerId: string) {
  const since = new Date(Date.now() - DAYS * DAY_MS);
  const others = { not: ownerId };

  const [likes, comments, commentLikes] = await Promise.all([
    prisma.activityLike.findMany({
      where: { ownerId, userId: others, createdAt: { gte: since } },
      select: { activityKey: true, userId: true },
    }),
    prisma.activityComment.findMany({
      where: { ownerId, userId: others, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        activityKey: true,
        body: true,
        userId: true,
        user: { select: { id: true, name: true, avatarColor: true, avatarLetter: true } },
      },
    }),
    prisma.activityCommentLike.count({
      where: { comment: { userId: ownerId }, userId: others, createdAt: { gte: since } },
    }),
  ]);

  return { likes, comments, commentLikes };
}

/* Nome curto de cada atividade: "Terminou Duna", "Começou Berserk", "Sequência de 3 dez". */
async function activityLabels(keys: string[]) {
  const parsed = keys.map((key) => ({ key, parsed: parseActivityKey(key) }));
  const bookIds = parsed.flatMap(({ parsed }) => (parsed && parsed.kind !== "streak" ? [parsed.bookId] : []));
  const books = bookIds.length
    ? await prisma.book.findMany({ where: { id: { in: bookIds } }, select: { id: true, title: true } })
    : [];
  const titles = new Map(books.map((book) => [book.id, book.title]));
  const labels: Record<string, string> = {};

  for (const { key, parsed: item } of parsed) {
    if (!item) continue;

    if (item.kind === "streak") {
      labels[key] = `Sequência de ${streakDayFormatter.format(new Date(`${item.date}T00:00:00Z`))}`;
    } else if (titles.has(item.bookId)) {
      labels[key] = `${item.kind === "started" ? "Começou" : "Terminou"} ${titles.get(item.bookId)}`;
    }
  }

  return labels;
}

/* "Repercussão": curtidas e comentários que a atividade da pessoa recebeu. Só para o dono. */
export async function loadReactionsData({ owner, isOwner }: WidgetDataProps) {
  if (!isOwner) {
    return { top: [], labels: {}, latest: [], numbers: [] } as unknown as Awaited<ReturnType<typeof build>>;
  }

  return build(owner.id);
}

async function build(ownerId: string) {
  const { likes, comments, commentLikes } = await getReactions(ownerId);

  /* Atividades que mais repercutiram: curtidas + comentários. */
  const scores = new Map<string, { likes: number; comments: number }>();

  for (const like of likes) {
    const score = scores.get(like.activityKey) ?? { likes: 0, comments: 0 };
    score.likes += 1;
    scores.set(like.activityKey, score);
  }

  for (const comment of comments) {
    const score = scores.get(comment.activityKey) ?? { likes: 0, comments: 0 };
    score.comments += 1;
    scores.set(comment.activityKey, score);
  }

  const top = [...scores]
    .sort((a, b) => b[1].likes + b[1].comments - (a[1].likes + a[1].comments))
    .slice(0, 10);
  const labels = await activityLabels(top.map(([key]) => key));
  const people = new Set([...likes.map((like) => like.userId), ...comments.map((comment) => comment.userId)]).size;
  const latest = comments.slice(0, 10);

  const numbers = [
    { label: likes.length === 1 ? "curtida" : "curtidas", value: likes.length },
    { label: comments.length === 1 ? "comentário" : "comentários", value: comments.length },
    { label: commentLikes === 1 ? "curtida nos seus comentários" : "curtidas nos seus comentários", value: commentLikes },
    { label: people === 1 ? "pessoa" : "pessoas", value: people },
  ];

  return { top, labels, latest, numbers };
}
