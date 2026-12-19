import type { Metadata } from "next";

import BackButton from "@/components/common/BackButton";
import ActivityDetail from "@/components/profile/ActivityDetail";
import { requireApprovedUser } from "@/lib/auth/session";
import type { getActivityView } from "@rainbound/core/pages/server/activity";

import { apiPageData } from "@/lib/api/server";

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
  await requireApprovedUser();
  const key = decodeKey((await params).key);
  const { event, isMine, person, books, social, comments } = await apiPageData<
    Awaited<ReturnType<typeof getActivityView>>
  >(`/v1/activities/${encodeURIComponent(key)}`);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-24 pt-32 sm:px-6 lg:px-10">
      <BackButton />

      <ActivityDetail
        event={event}
        isMine={isMine}
        person={person}
        books={books}
        now={pageNow()}
        social={social}
        comments={comments}
      />
    </div>
  );
}
