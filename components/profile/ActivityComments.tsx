"use client";

import { useRef, useState } from "react";

import EmptyNote from "@/components/common/EmptyNote";
import FormError from "@/components/common/FormError";
import type { ActivityCommentView } from "@/lib/reading/activityFormat";

import ActivityCommentRow from "./ActivityCommentRow";
import CommentComposer from "./CommentComposer";
import { useCommentThread } from "./useCommentThread";

type ActivityCommentsProps = {
  activityKey: string;
  now: number;
  initial: ActivityCommentView[];
  total: number;
  complete?: boolean;
  variant?: "feed" | "page";
  canPost: boolean;
  /* Avisa o item quando a contagem muda (+1 ao enviar, -N ao apagar). */
  onCountChange: (delta: number) => void;
};

const loadMoreClass =
  "cursor-pointer self-start text-xs text-contrast/70 underline-offset-2 hover:text-contrast hover:underline disabled:cursor-wait";

/*
 * Conversa de uma atividade embaixo do item (ActivityItem) e na página
 * dela: os comentários do mais antigo ao mais novo, cada um com as
 * respostas recuadas embaixo, e o campo para escrever (que vira
 * "Respondendo a ..." pelo "Responder"). No feed vêm só os mais recentes,
 * sem as respostas; "Ver a conversa inteira" e "Ver respostas" carregam
 * tudo. O estado e as ações ficam em useCommentThread.
 */
export default function ActivityComments({
  activityKey,
  now,
  initial,
  total,
  complete = false,
  variant = "feed",
  canPost,
  onCountChange,
}: ActivityCommentsProps) {
  const thread = useCommentThread({ activityKey, initial, total, complete, onCountChange });
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<ActivityCommentView | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isPage = variant === "page";

  function handleReply(comment: ActivityCommentView) {
    setReplyTo(comment);
    /* Resposta de resposta fica no mesmo fio: o @ diz a quem. */
    if (comment.parentId !== null && !draft.trim()) setDraft(`@${comment.author.username} `);
    inputRef.current?.focus();
  }

  function handleDelete(target: ActivityCommentView) {
    thread.remove(target, () => {
      if (replyTo && (replyTo.id === target.id || replyTo.parentId === target.id)) setReplyTo(null);
    });
  }

  const rowProps = {
    now,
    canInteract: canPost,
    busy: thread.isPending,
    large: isPage,
    onReply: handleReply,
    onDelete: handleDelete,
  };

  const loadMore = (label: string) => (
    <button type="button" onClick={thread.loadAll} disabled={thread.isLoadingAll} className={loadMoreClass}>
      {thread.isLoadingAll ? "Carregando…" : label}
    </button>
  );

  const composer = canPost && (
    <CommentComposer
      id={`comment-${activityKey}`}
      draft={draft}
      onDraftChange={setDraft}
      replyTo={replyTo}
      onCancelReply={() => setReplyTo(null)}
      onSubmit={(body) =>
        thread.post(body, replyTo?.id ?? null, () => {
          setDraft("");
          setReplyTo(null);
        })
      }
      pending={thread.isPending}
      large={isPage}
      inputRef={inputRef}
    />
  );

  const { comments } = thread;

  return (
    <div className={isPage ? "flex flex-col gap-6" : "flex flex-col gap-3 bg-darkest/30 p-3"}>
      {isPage && composer}

      {isPage && comments !== null && comments.length === 0 && !thread.failed && (
        <EmptyNote>Ninguém comentou ainda.{canPost && " Comece a conversa."}</EmptyNote>
      )}

      {thread.failed ? (
        <p className="text-xs text-contrast/60">Não foi possível carregar os comentários.</p>
      ) : comments === null ? (
        <p className="text-xs text-contrast/60">Carregando…</p>
      ) : (
        comments.length > 0 && (
          <>
            {thread.hidden > 0 && loadMore("Ver a conversa inteira")}
            <ol className={isPage ? "flex flex-col divide-y divide-contrast/10" : "flex flex-col gap-3"}>
              {comments.map((comment) => {
                const missingReplies = comment.replyCount - comment.replies.length;

                return (
                  <li key={comment.id} className={isPage ? "flex flex-col gap-4 py-5 first:pt-0" : "flex flex-col gap-2.5"}>
                    <ActivityCommentRow comment={comment} {...rowProps} />

                    {(comment.replies.length > 0 || missingReplies > 0) && (
                      <div
                        className={`flex flex-col border-l border-contrast/10 ${isPage ? "ml-[3.25rem] gap-4 pl-4" : "ml-[2.1rem] gap-2.5 pl-3"}`}
                      >
                        {comment.replies.map((reply) => (
                          <ActivityCommentRow key={reply.id} comment={reply} {...rowProps} />
                        ))}

                        {missingReplies > 0 &&
                          loadMore(missingReplies === 1 ? "Ver 1 resposta" : `Ver ${missingReplies} respostas`)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )
      )}

      {!isPage && composer}

      <FormError message={thread.error} size="xs" />
    </div>
  );
}
