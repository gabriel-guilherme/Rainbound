import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import PageTabs from "@/components/common/PageTabs";
import { requireApprovedUser } from "@/lib/auth/session";
import { FOLLOW_LIST_LIMIT } from "@rainbound/core/profile/rules";
import type { getProfileFollows } from "@rainbound/core/pages/server/profile";

import { apiPageData } from "@/lib/api/server";

import Avatar from "./Avatar";
import FollowList from "./FollowList";
import FollowsModal from "./FollowsModal";

type ProfileFollowsPageProps = {
  username: string;
  direction: "followers" | "following";
  variant: "page" | "modal";
};

/*
 * Seguidores e seguindo de um perfil (/u/<username>/seguidores e
 * /seguindo), com abas para trocar entre as duas listas.
 */
export default async function ProfileFollowsPage({
  username,
  direction,
  variant,
}: ProfileFollowsPageProps) {
  const viewer = await requireApprovedUser();
  const { profile, people } = await apiPageData<Awaited<ReturnType<typeof getProfileFollows>>>(
    `/v1/profiles/${encodeURIComponent(username)}/${direction}`,
  );
  const isOwner = profile.id === viewer.id;
  const base = `/u/${profile.username}`;

  const tabs = [
    { id: "seguidores", href: `${base}/seguidores`, label: "Seguidores", count: profile.followers, active: direction === "followers" },
    { id: "seguindo", href: `${base}/seguindo`, label: "Seguindo", count: profile.following, active: direction === "following" },
  ];

  const emptyText =
    direction === "followers"
      ? isOwner
        ? "Ninguém segue você ainda."
        : `Ninguém segue ${profile.name} ainda.`
      : isOwner
        ? "Você ainda não segue ninguém."
        : `${profile.name} ainda não segue ninguém.`;

  /* No modal, trocar de aba não empilha histórico: "voltar" fecha. */
  const tabsNav = (
    <PageTabs
      label="Listas do perfil"
      replace={variant === "modal"}
      surface="panel"
      tabs={tabs.map((tab) => ({
        ...tab,
        label: (
          <>
            {tab.label} <span className="tabular-nums">{tab.count}</span>
          </>
        ),
      }))}
    />
  );

  const list = (
    <>
      <FollowList people={people} viewerId={viewer.id} emptyText={emptyText} />
      {people.length >= FOLLOW_LIST_LIMIT && (
        <p className="py-3 text-center text-xs text-contrast/60">
          Mostrando as {FOLLOW_LIST_LIMIT} mais recentes.
        </p>
      )}
    </>
  );

  if (variant === "modal") {
    return (
      <FollowsModal
        title={
          <span className="flex items-center gap-3">
            <Avatar avatar={profile.avatar} size={32} />
            <span className="truncate">{profile.name}</span>
          </span>
        }
        tabs={tabsNav}
      >
        {list}
      </FollowsModal>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10 pt-32">
      <Link
        href={base}
        className="flex items-center gap-3 self-start text-sm text-contrast/75 transition-colors hover:text-contrast"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <Avatar avatar={profile.avatar} size={28} />
        Voltar ao perfil de {profile.name}
      </Link>

      {tabsNav}
      {list}
    </div>
  );
}
