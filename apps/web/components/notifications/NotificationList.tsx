"use client";

import Link from "next/link";

import NotificationBadge from "@/components/common/NotificationBadge";
import Avatar from "@/components/profile/Avatar";
import FollowButton from "@/components/profile/FollowButton";
import { formatActorNames, formatNotificationWhen } from "@rainbound/core/notifications/format";
import type { NotificationGroup } from "@rainbound/core/notifications/server";
import { activityHref } from "@rainbound/core/reading/activityFormat";

type NotificationListProps = {
  groups: NotificationGroup[];
  now: number;
  onNavigate?: () => void;
};

function describe(group: NotificationGroup) {
  const names = formatActorNames(
    group.actors.map((actor) => actor.name),
    group.total,
  );

  switch (group.type) {
    case "FOLLOW":
      return `${names} ${group.total === 1 ? "começou" : "começaram"} a seguir você`;
    case "LIKE":
      return `${names} ${group.total === 1 ? "curtiu" : "curtiram"} sua atividade`;
    case "COMMENT":
      return `${names} ${group.total === 1 ? "comentou" : "comentaram"} na sua atividade`;
    case "REPLY":
      return `${names} ${group.total === 1 ? "respondeu" : "responderam"} seu comentário`;
    case "COMMENT_LIKE":
      return `${names} ${group.total === 1 ? "curtiu" : "curtiram"} seu comentário`;
  }
}

/*
 * Para onde a linha leva: a página da atividade (rolando até o
 * comentário, quando há um) ou, nas de seguir de uma pessoa só, o perfil.
 */
function groupHref(group: NotificationGroup, single: boolean) {
  if (group.activityKey) {
    return activityHref(group.activityKey) + (group.commentId ? `#comentario-${group.commentId}` : "");
  }

  return single ? `/u/${group.actors[0].username}` : null;
}

/*
 * Linhas de notificação (painel do sino e /notificacoes): avatar (dois
 * sobrepostos quando agrupadas), texto, quando e "Seguir de volta" para
 * quem ainda não segue de volta. O texto leva à atividade (curtidas,
 * comentários, respostas) ou ao perfil. As não lidas ficam destacadas.
 */
export default function NotificationList({ groups, now, onNavigate }: NotificationListProps) {
  return (
    <ul className="flex flex-col">
      {groups.map((group) => {
        const [first, second] = group.actors;
        const single = group.total === 1;
        const href = groupHref(group, single);

        return (
          <li
            key={group.key}
            className={`flex items-center gap-3 border-b border-contrast/10 px-4 py-3 last:border-b-0 ${
              group.unread ? "bg-interaction/8" : ""
            }`}
          >
            <Link
              href={`/u/${first.username}`}
              onClick={onNavigate}
              aria-label={`Perfil de ${first.name}`}
              className="relative size-10 shrink-0"
            >
              {second ? (
                <>
                  <Avatar avatar={second.avatar} size={28} className="absolute bottom-0 right-0 ring-2 ring-primary" />
                  <Avatar avatar={first.avatar} size={28} className="absolute left-0 top-0 ring-2 ring-primary" />
                </>
              ) : (
                <Avatar avatar={first.avatar} size={40} />
              )}
            </Link>

            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug">
                {href ? (
                  <Link href={href} onClick={onNavigate} className="hover:text-danger">
                    {describe(group)}
                  </Link>
                ) : (
                  describe(group)
                )}
              </p>
              <p className="text-xs text-contrast/65">{formatNotificationWhen(group.latestAt, now)}</p>
            </div>

            {group.type === "FOLLOW" && single && !first.followedBack && (
              <FollowButton
                userId={first.id}
                name={first.name}
                following={false}
                size="sm"
                followLabel="Seguir de volta"
              />
            )}

            {group.unread && (
              <NotificationBadge label="Não lida" />
            )}
          </li>
        );
      })}
    </ul>
  );
}
