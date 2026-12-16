"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import EmptyNote from "@/components/common/EmptyNote";
import FormError from "@/components/common/FormError";
import { COMMENT_PREVIEW, type ActivityCommentView } from "@rainbound/core/reading/activityFormat";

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

/*
 * Comentário ou resposta que chega (enviado, "Ver a conversa inteira",
 * "Ver respostas") abre espaço pela altura; o que sai (apagado, ocultado)
 * fecha. O overflow só fica escondido durante a animação, para não cortar
 * o destaque do comentário aberto pelo link (#comentario-<id>).
 */
const ROW_MOTION = {
  initial: { height: 0, opacity: 0, overflow: "hidden" },
  animate: { height: "auto", opacity: 1, transitionEnd: { overflow: "visible" } },
  exit: { height: 0, opacity: 0, overflow: "hidden" },
  transition: { duration: 0.22, ease: [0.2, 0.8, 0.2, 1] },
} as const;

const loadMoreClass =
  "cursor-pointer self-start text-xs text-contrast/70 underline-offset-2 hover:text-contrast hover:underline disabled:cursor-wait";

/*
 * Conversa de uma atividade embaixo do item (ActivityItem) e na página
 * dela: os comentários do mais antigo ao mais novo, cada um com as
 * respostas recuadas embaixo, e o campo para escrever (que vira
 * "Respondendo a ..." pelo "Responder"). No feed vêm só os mais recentes,
 * com as respostas fechadas; "Ver a conversa inteira" e "Ver respostas"
 * abrem (carregando o que faltar) e "Ocultar ..." fecha de novo, sem ir
 * ao servidor. Na página, as respostas começam abertas. Quem chega abre
 * espaço e quem sai fecha (ROW_MOTION); ao carregar, tudo já vem aberto.
 * O estado e as ações ficam em useCommentThread.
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
  const [expanded, setExpanded] = useState(false);
  const [toggled, setToggled] = useState<Set<number>>(() => new Set());

  /*
   * Na página, vindo de uma notificação (#comentario-<id>): volta ao topo
   * na hora e desce deslizando até o comentário, sem depender da rolagem
   * do Next (que deixava a página parada no fim).
   */
  useEffect(() => {
    if (!isPage || !window.location.hash.startsWith("#comentario-")) return;

    const target = document.getElementById(window.location.hash.slice(1));

    if (!target) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.scrollTo({ top: 0, behavior: "instant" });

    const frame = requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "center" });
    });

    return () => cancelAnimationFrame(frame);
  }, [isPage]);

  function repliesOpen(id: number) {
    return isPage !== toggled.has(id);
  }

  function setRepliesOpen(id: number, open: boolean) {
    setToggled((current) => {
      const next = new Set(current);

      if (open === isPage) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function handleShowAll() {
    setExpanded(true);
    if (thread.hidden > 0) thread.loadAll();
  }

  function handleShowReplies(comment: ActivityCommentView) {
    setRepliesOpen(comment.id, true);
    if (comment.replies.length < comment.replyCount) thread.loadAll();
  }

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
    activityKey,
  };

  const toggleButton = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} disabled={thread.isLoadingAll} className={loadMoreClass}>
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
          if (replyTo) setRepliesOpen(replyTo.parentId ?? replyTo.id, true);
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
  const visible = comments && !isPage && !expanded ? comments.slice(-COMMENT_PREVIEW) : comments;
  const canShowAll = !isPage && !expanded && comments !== null && (thread.hidden > 0 || comments.length > COMMENT_PREVIEW);
  const canHideAll = !isPage && expanded && comments !== null && comments.length > COMMENT_PREVIEW;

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
            {canShowAll && toggleButton("Ver a conversa inteira", handleShowAll)}
            {canHideAll && toggleButton("Ocultar comentários anteriores", () => setExpanded(false))}
            <ol className={isPage ? "flex flex-col divide-y divide-contrast/10" : "flex flex-col gap-3"}>
              <AnimatePresence initial={false}>
                {visible!.map((comment) => {
                  const replyTotal = Math.max(comment.replyCount, comment.replies.length);
                  const open = repliesOpen(comment.id) && comment.replies.length > 0;

                  return (
                    <motion.li key={comment.id} {...ROW_MOTION} className="group/comment">
                      <div className={isPage ? "flex flex-col gap-4 py-5 group-first/comment:pt-0" : "flex flex-col gap-2.5"}>
                        <ActivityCommentRow comment={comment} {...rowProps} />

                        {replyTotal > 0 && (
                          <div
                            className={`flex flex-col border-l border-contrast/10 ${isPage ? "ml-[3.25rem] gap-4 pl-4" : "ml-[2.1rem] gap-2.5 pl-3"}`}
                          >
                            <AnimatePresence initial={false}>
                              {open &&
                                comment.replies.map((reply) => (
                                  <motion.div key={reply.id} {...ROW_MOTION}>
                                    <ActivityCommentRow comment={reply} {...rowProps} />
                                  </motion.div>
                                ))}
                            </AnimatePresence>

                            {open && comment.replies.length < comment.replyCount &&
                              toggleButton(
                                `Ver as outras ${comment.replyCount - comment.replies.length}`,
                                thread.loadAll,
                              )}

                            {open
                              ? toggleButton("Ocultar respostas", () => setRepliesOpen(comment.id, false))
                              : toggleButton(
                                  replyTotal === 1 ? "Ver 1 resposta" : `Ver ${replyTotal} respostas`,
                                  () => handleShowReplies(comment),
                                )}
                          </div>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          </>
        )
      )}

      {!isPage && composer}

      <FormError message={thread.error} size="xs" />
    </div>
  );
}
