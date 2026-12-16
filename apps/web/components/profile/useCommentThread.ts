"use client";

import { useEffect, useState, useTransition } from "react";

import { loadComments, postComment, removeComment } from "@/app/people/actions";
import { confirmDialog } from "@/components/common/confirmDialog";
import type { ActivityCommentView } from "@rainbound/core/reading/activityFormat";
import { addToThread, countThread, removeFromThread } from "@rainbound/core/reading/commentThread";

type ThreadOptions = {
  activityKey: string;
  initial: ActivityCommentView[];
  total: number;
  complete: boolean;
  /* Avisa quando a contagem muda (+1 ao enviar, -N ao apagar). */
  onCountChange: (delta: number) => void;
};

/*
 * Estado da conversa de uma atividade (ActivityComments): os comentários
 * carregados, se já é a conversa inteira e as ações de carregar tudo,
 * comentar ou responder e apagar, com a mensagem de erro de cada uma.
 */
export function useCommentThread({ activityKey, initial, total, complete, onCountChange }: ThreadOptions) {
  const [comments, setComments] = useState<ActivityCommentView[] | null>(
    complete || initial.length > 0 || total === 0 ? initial : null,
  );
  const [full, setFull] = useState(complete || total === 0);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");
  const [isLoadingAll, startLoadingAll] = useTransition();
  const [isPending, startTransition] = useTransition();

  /* Sem os já carregados (aberto pelo botão numa atividade sem prévia): carrega agora. */
  useEffect(() => {
    if (comments !== null) return;

    let active = true;

    loadComments(activityKey)
      .then((result) => {
        if (!active) return;
        if (result) {
          setComments(result);
          setFull(true);
        } else {
          setFailed(true);
        }
      })
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, [activityKey, comments]);

  function loadAll() {
    startLoadingAll(async () => {
      try {
        const result = await loadComments(activityKey);

        if (result) {
          setComments(result);
          setFull(true);
        }
      } catch {
        setError("Não foi possível carregar. Tente de novo.");
      }
    });
  }

  /* Comenta ou responde; `onDone` roda só se deu certo (limpar o campo). */
  function post(body: string, replyToId: number | null, onDone: () => void) {
    setError("");
    startTransition(async () => {
      try {
        const comment = await postComment(activityKey, body, replyToId);

        if (!comment) {
          setError("Não foi possível comentar.");
          return;
        }

        setComments((current) => addToThread(current ?? [], comment));
        onDone();
        onCountChange(1);
      } catch {
        setError("Não foi possível comentar. Tente de novo.");
      }
    });
  }

  async function remove(target: ActivityCommentView, onDone: () => void) {
    const confirmed = await confirmDialog({
      title: target.replyCount > 0 ? "Apagar o comentário e as respostas?" : "Apagar este comentário?",
      message: "Não dá para desfazer.",
      confirmLabel: "Apagar",
    });

    if (!confirmed) return;

    startTransition(async () => {
      try {
        const removed = await removeComment(target.id);

        if (!removed) return;

        setComments((current) => removeFromThread(current ?? [], target));
        onDone();
        onCountChange(-removed);
      } catch {
        setError("Não foi possível apagar. Tente de novo.");
      }
    });
  }

  return {
    comments,
    failed,
    error,
    /* Quantos ainda não vieram (só no feed, antes de carregar tudo). */
    hidden: comments && !full ? Math.max(0, total - countThread(comments)) : 0,
    isLoadingAll,
    isPending,
    loadAll,
    post,
    remove,
  };
}
