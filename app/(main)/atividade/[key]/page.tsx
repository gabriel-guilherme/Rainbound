import type { Metadata } from "next";
import { notFound } from "next/navigation";

import BackButton from "@/components/common/BackButton";
import ActivityDetail from "@/components/profile/ActivityDetail";
import { requireApprovedUser } from "@/lib/auth/session";
import { getAvatar } from "@/lib/profile/avatar";
import { getActivityBooks, getActivityByKey } from "@/lib/reading/activityPage";
import { activityOwnerFor } from "@/lib/reading/activityAccess";
import { listActivityComments } from "@/lib/reading/activityComments";
import { getActivitySocial } from "@/lib/reading/activitySocial";
import { prisma } from "@/lib/services/prisma";
import { getTimeZone } from "@/lib/streak/server";

export const metadata: Metadata = { title: "Atividade" };

function pageNow() {
  return Date.now();
}

/* A chave chega como veio na URL ("started%3A12") ou já decodificada. */
function decodeKey(raw: string) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/*
 * Página de uma atividade (/atividade/[chave]), em tamanho grande
 * (ActivityDetail): o livro com os dados dele, os volumes de um grupo, as
 * curtidas e a conversa inteira aberta. Chega-se a ela pelas notificações
 * de curtida, comentário e resposta e clicando no item no feed. Só abre
 * para quem pode ver a atividade (activityOwnerFor); senão, 404.
 */
export default async function ActivityPage({ params }: { params: Promise<{ key: string }> }) {
  const { id: viewerId } = await requireApprovedUser();
  const key = decodeKey((await params).key);
  const ownerId = await activityOwnerFor(viewerId, key);

  if (!ownerId) notFound();

  const [event, owner, social, comments, timeZone] = await Promise.all([
    getActivityByKey(viewerId, key),
    prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true, name: true, username: true, avatarColor: true, avatarLetter: true },
    }),
    getActivitySocial(viewerId, [key]),
    listActivityComments(viewerId, key),
    getTimeZone(),
  ]);

  if (!event || !owner?.username) notFound();

  const books = await getActivityBooks(viewerId, event, timeZone);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-24 pt-32 sm:px-6 lg:px-10">
      <BackButton />

      <ActivityDetail
        event={event}
        isMine={ownerId === viewerId}
        person={{ name: owner.name, username: owner.username, avatar: getAvatar(owner) }}
        books={books}
        now={pageNow()}
        social={social[key]}
        comments={comments ?? []}
      />
    </div>
  );
}
