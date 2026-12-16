import { Heart, MessageCircle } from "lucide-react";
import Link from "next/link";

import { activityHref } from "@rainbound/core/reading/activityFormat";
import { getAvatar } from "@rainbound/core/profile/avatar";

import Avatar from "@/components/profile/Avatar";

import { VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadReactionsData } from "@rainbound/core/widgets/reactions";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

const DAYS = 30;
/*
 * "Repercussão": o que a atividade da pessoa recebeu nos últimos 30 dias:
 * curtidas, comentários (de outras pessoas) e curtidas nos comentários
 * dela, as atividades que mais repercutiram e os últimos comentários.
 * Só para o dono (fora do catálogo do perfil).
 */
export default async function Reactions({ variant, look, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const { top, labels, latest, numbers } = await loadWidgetData<typeof loadReactionsData>("reactions", { variant, look, owner, isOwner });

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
                    <span className="min-w-0 truncate text-sm">{labels[key] ?? "Atividade"}</span>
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
