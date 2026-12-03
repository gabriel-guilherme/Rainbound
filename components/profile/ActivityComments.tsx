"use client";

import Link from "next/link";
import { useEffect, useState, useTransition, type FormEvent } from "react";

import { loadComments, postComment, removeComment } from "@/app/people/actions";
import { fieldClass } from "@/components/common/fieldStyles";
import {
  formatActivityWhen,
  MAX_COMMENT_LENGTH,
  type ActivityCommentView,
} from "@/lib/reading/activityFormat";

import Avatar from "./Avatar";

type ActivityCommentsProps = {
  activityKey: string;
  now: number;
  /* Já carregados com a atividade (os mais recentes); sem eles, carrega ao abrir. */
  initial: ActivityCommentView[];
  /* Quantos existem: mais que os carregados mostra "Ver todos". */
  total: number;
  /* Sem login aprovado, só lê. */
  canPost: boolean;
  /* Avisa o item quando a contagem muda (+1 ao enviar, -1 ao apagar). */
  onCountChange: (delta: number) => void;
};

/*
 * Conversa de uma atividade embaixo do item (ActivityItem): aberta já
 * com os mais recentes quando há comentários, ou pelo botão. "Ver todos"
 * carrega o resto. Do mais antigo ao mais novo, com o campo para escrever
 * no fim. Apaga quem escreveu ou o dono da atividade.
 */
export default function ActivityComments({
  activityKey,
  now,
  initial,
  total,
  canPost,
  onCountChange,
}: ActivityCommentsProps) {
  const [comments, setComments] = useState<ActivityCommentView[] | null>(
    initial.length > 0 || total === 0 ? initial : null,
  );
  const [failed, setFailed] = useState(false);
  const [isLoadingAll, startLoadingAll] = useTransition();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  /* Sem os já carregados (aberto pelo botão numa atividade sem prévia): carrega agora. */
  useEffect(() => {
    if (comments !== null) return;

    let active = true;

    loadComments(activityKey)
      .then((result) => {
        if (!active) return;
        if (result) setComments(result);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));

    return () => {
      active = false;
    };
  }, [activityKey, comments]);

  function handleLoadAll() {
    startLoadingAll(async () => {
      try {
        const result = await loadComments(activityKey);

        if (result) setComments(result);
      } catch {
        setError("Não foi possível carregar. Tente de novo.");
      }
    });
  }

  const hidden = comments ? total - comments.length : 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const body = draft.trim();

    if (!body) return;

    setError("");
    startTransition(async () => {
      try {
        const comment = await postComment(activityKey, body);

        if (!comment) {
          setError("Não foi possível comentar.");
          return;
        }

        setComments((current) => [...(current ?? []), comment]);
        setDraft("");
        onCountChange(1);
      } catch {
        setError("Não foi possível comentar. Tente de novo.");
      }
    });
  }

  function handleDelete(id: number) {
    if (!confirm("Apagar este comentário?")) return;

    startTransition(async () => {
      try {
        if (await removeComment(id)) {
          setComments((current) => current?.filter((comment) => comment.id !== id) ?? null);
          onCountChange(-1);
        }
      } catch {
        setError("Não foi possível apagar. Tente de novo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 bg-darkest/30 p-3">
      {failed ? (
        <p className="text-xs text-contrast/60">Não foi possível carregar os comentários.</p>
      ) : comments === null ? (
        <p className="text-xs text-contrast/60">Carregando…</p>
      ) : (
        comments.length > 0 && (
          <>
            {hidden > 0 && (
              <button
                type="button"
                onClick={handleLoadAll}
                disabled={isLoadingAll}
                className="cursor-pointer self-start text-xs text-contrast/70 underline-offset-2 hover:text-contrast hover:underline disabled:cursor-wait"
              >
                {isLoadingAll ? "Carregando…" : `Ver ${hidden === 1 ? "o comentário anterior" : `os ${hidden} anteriores`}`}
              </button>
            )}
            <ol className="flex flex-col gap-3">
              {comments.map((comment) => (
                <li key={comment.id} className="flex gap-2.5">
                  <Link href={`/u/${comment.author.username}`} aria-label={`Perfil de ${comment.author.name}`} className="shrink-0">
                    <Avatar avatar={comment.author.avatar} size={26} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
                      <Link href={`/u/${comment.author.username}`} className="text-[13px] font-semibold hover:text-danger">
                        {comment.author.name}
                      </Link>
                      <span className="text-contrast/55">{formatActivityWhen(new Date(comment.createdAt), now)}</span>
                      {comment.canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(comment.id)}
                          disabled={isPending}
                          className="cursor-pointer text-contrast/55 underline-offset-2 hover:text-danger hover:underline disabled:cursor-wait"
                        >
                          Apagar
                        </button>
                      )}
                    </p>
                    <p className="whitespace-pre-line break-words text-sm leading-snug text-contrast/90">{comment.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )
      )}

      {canPost && (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <label htmlFor={`comment-${activityKey}`} className="sr-only">
            Comentário
          </label>
          <input
            id={`comment-${activityKey}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder="Escreva um comentário…"
            autoComplete="off"
            className={`${fieldClass} h-10 min-w-0 flex-1 text-sm`}
          />
          <button
            type="submit"
            disabled={isPending || !draft.trim()}
            className="btn-shelf shrink-0 bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-60"
          >
            Enviar
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
