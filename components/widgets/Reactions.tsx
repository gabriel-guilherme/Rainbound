import { Heart, MessageCircle } from "lucide-react";
import Link from "next/link";

import { activityHref, parseActivityKey } from "@/lib/reading/activityFormat";
import { getAvatar } from "@/lib/profile/avatar";
import { prisma } from "@/lib/services/prisma";

import Avatar from "@/components/profile/Avatar";

import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

const DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const streakDayFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "UTC" });

/*
 * "Repercussão": o que a atividade da pessoa recebeu nos últimos 30 dias:
 * curtidas, comentários (de outras pessoas) e curtidas nos comentários
 * dela, as atividades que mais repercutiram e os últimos comentários.
 * Só para o dono (fora do catálogo do perfil).
 */
export default async function Reactions({ variant, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const { likes, comments, commentLikes } = await getReactions(owner.id);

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

  return (
    <WidgetCard title="Repercussão" action={{ href: "/notificacoes", label: "Notificações" }}>
      <p className="-mt-2 text-xs text-contrast/50">Últimos {DAYS} dias</p>

      <dl className="flex flex-wrap gap-x-6 gap-y-2 tabular-nums">
        {numbers.map((item) => (
          <div key={item.label} className="flex items-baseline gap-2">
            <dt className="order-2 text-xs text-contrast/55">{item.label}</dt>
            <dd className="title-shelf text-3xl">{item.value}</dd>
          </div>
        ))}
      </dl>

      {top.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhuma curtida ou comentário nos últimos {DAYS} dias.</p>
      ) : (
        <div className={variant === "wide" ? "grid gap-4 sm:grid-cols-2" : "flex flex-col gap-4"}>
          <div>
            <p className="text-[11px] uppercase tracking-widest text-contrast/40">Mais repercutiram</p>
            <ol className={`${VERTICAL_SCROLL} mt-1.5 flex max-h-48 flex-col`}>
              {top.map(([key, score]) => (
                <li key={key} className="border-t border-contrast/10 first:border-t-0">
                  <Link href={activityHref(key)} className="flex items-baseline justify-between gap-3 py-2 hover:text-danger">
                    <span className="min-w-0 truncate text-sm">{labels.get(key) ?? "Atividade"}</span>
                    <span className="flex shrink-0 items-center gap-2.5 text-xs tabular-nums text-contrast/50">
                      <span className="flex items-center gap-1" aria-label={`${score.likes} curtidas`}>
                        <Heart size={12} aria-hidden="true" /> {score.likes}
                      </span>
                      <span className="flex items-center gap-1" aria-label={`${score.comments} comentários`}>
                        <MessageCircle size={12} aria-hidden="true" /> {score.comments}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>

          {latest.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-contrast/40">Últimos comentários</p>
              <ul className={`${VERTICAL_SCROLL} mt-1.5 flex max-h-48 flex-col gap-2`}>
                {latest.map((comment) => (
                  <li key={comment.id}>
                    <Link
                      href={`${activityHref(comment.activityKey)}#comentario-${comment.id}`}
                      className="group flex gap-2.5"
                    >
                      <Avatar avatar={getAvatar(comment.user)} size={24} />
                      <span className="min-w-0 text-sm">
                        <span className="font-medium group-hover:text-danger">{comment.user.name}</span>{" "}
                        <span className="line-clamp-2 text-contrast/75">{comment.body}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </WidgetCard>
  );
}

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
  const labels = new Map<string, string>();

  for (const { key, parsed: item } of parsed) {
    if (!item) continue;

    if (item.kind === "streak") {
      labels.set(key, `Sequência de ${streakDayFormatter.format(new Date(`${item.date}T00:00:00Z`))}`);
    } else if (titles.has(item.bookId)) {
      labels.set(key, `${item.kind === "started" ? "Começou" : "Terminou"} ${titles.get(item.bookId)}`);
    }
  }

  return labels;
}
