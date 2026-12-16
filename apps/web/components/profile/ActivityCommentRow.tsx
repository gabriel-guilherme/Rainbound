"use client";

import Link from "next/link";

import { toggleCommentLikeAction } from "@/app/people/actions";
import { activityHref, formatActivityWhen, type ActivityCommentView } from "@rainbound/core/reading/activityFormat";
import { reportHref } from "@rainbound/core/reports/rules";

import Avatar from "./Avatar";
import LikeButton from "./LikeButton";

type ActivityCommentRowProps = {
  comment: ActivityCommentView;
  now: number;
  canInteract: boolean;
  busy: boolean;
  large?: boolean;
  /* Atividade da conversa: monta o endereço do comentário no "Denunciar". */
  activityKey: string;
  onReply: (comment: ActivityCommentView) => void;
  onDelete: (comment: ActivityCommentView) => void;
};

const actionClass =
  "inline-flex cursor-pointer items-center gap-1 tabular-nums underline-offset-2 transition-colors disabled:cursor-wait";

/*
 * Um comentário da conversa (ActivityComments): autor, quando, o texto e
 * as ações (curtir, responder, apagar; denunciar o de outra pessoa).
 */
export default function ActivityCommentRow({
  comment,
  now,
  canInteract,
  busy,
  large = false,
  activityKey,
  onReply,
  onDelete,
}: ActivityCommentRowProps) {
  const isReply = comment.parentId !== null;

  return (
    <div
      id={`comentario-${comment.id}`}
      className={`flex scroll-mt-32 target:bg-interaction/10 target:outline target:outline-8 target:outline-interaction/10 ${large ? "gap-3.5" : "gap-2.5"}`}
    >
      <Link href={`/u/${comment.author.username}`} aria-label={`Perfil de ${comment.author.name}`} className="shrink-0">
        <Avatar avatar={comment.author.avatar} size={large ? (isReply ? 30 : 38) : isReply ? 22 : 26} />
      </Link>

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
          <Link
            href={`/u/${comment.author.username}`}
            className={`font-semibold hover:text-danger ${large ? "text-[15px]" : "text-[13px]"}`}
          >
            {comment.author.name}
          </Link>
          <span className="text-contrast/55">{formatActivityWhen(new Date(comment.createdAt), now)}</span>
        </p>

        <p
          className={`whitespace-pre-line break-words text-contrast/90 ${large ? "mt-1 text-base leading-relaxed" : "text-sm leading-snug"}`}
        >
          {comment.body}
        </p>

        <div className={`flex flex-wrap items-center text-xs text-contrast/60 ${large ? "mt-2 gap-x-4" : "mt-1 gap-x-3"}`}>
          <LikeButton
            toggle={() => toggleCommentLikeAction(comment.id)}
            initial={comment}
            canLike={canInteract && comment.canLike}
            subject="comentário"
          />

          {canInteract && (
            <button type="button" onClick={() => onReply(comment)} className={`${actionClass} hover:text-contrast hover:underline`}>
              Responder
            </button>
          )}

          {comment.canDelete && (
            <button
              type="button"
              onClick={() => onDelete(comment)}
              disabled={busy}
              className={`${actionClass} hover:text-danger hover:underline`}
            >
              Apagar
            </button>
          )}

          {comment.canLike && (
            <Link
              href={reportHref(`${activityHref(activityKey)}#comentario-${comment.id}`)}
              className={`${actionClass} ml-auto text-contrast/45 hover:text-danger hover:underline`}
            >
              Denunciar
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
