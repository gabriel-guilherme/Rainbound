"use client";

import { X } from "lucide-react";
import type { FormEvent, RefObject } from "react";

import { fieldClass } from "@/components/common/fieldStyles";
import { MAX_COMMENT_LENGTH, type ActivityCommentView } from "@rainbound/core/reading/activityFormat";

type CommentComposerProps = {
  id: string;
  draft: string;
  onDraftChange: (value: string) => void;
  /* Comentário sendo respondido (mostra "Respondendo a ..."). */
  replyTo: ActivityCommentView | null;
  onCancelReply: () => void;
  onSubmit: (body: string) => void;
  pending: boolean;
  /* Página da atividade: campo maior e convite no lugar do texto padrão. */
  large: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
};

/*
 * Campo para comentar ou responder numa atividade (ActivityComments). O
 * texto fica com quem usa (o "Responder" pode começar a resposta com o
 * @ da pessoa); Esc cancela a resposta.
 */
export default function CommentComposer({
  id,
  draft,
  onDraftChange,
  replyTo,
  onCancelReply,
  onSubmit,
  pending,
  large,
  inputRef,
}: CommentComposerProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const body = draft.trim();

    if (body) onSubmit(body);
  }

  const placeholder = replyTo
    ? "Escreva uma resposta…"
    : large
      ? "O que você achou? Escreva um comentário…"
      : "Escreva um comentário…";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
      {replyTo && (
        <p className="flex items-center gap-1.5 text-xs text-contrast/70">
          Respondendo a <strong className="font-semibold text-contrast">{replyTo.author.name}</strong>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancelar resposta"
            className="cursor-pointer p-0.5 hover:text-danger"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </p>
      )}

      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">
          {replyTo ? `Resposta a ${replyTo.author.name}` : "Comentário"}
        </label>
        <input
          ref={inputRef}
          id={id}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && replyTo) onCancelReply();
          }}
          maxLength={MAX_COMMENT_LENGTH}
          placeholder={placeholder}
          autoComplete="off"
          className={`${fieldClass} ${large ? "h-12 text-base" : "h-10 text-sm"} min-w-0 flex-1`}
        />
        <button
          type="submit"
          disabled={pending || !draft.trim()}
          className={`btn-shelf shrink-0 bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-60 ${large ? "h-12 px-6" : ""}`}
        >
          Enviar
        </button>
      </div>
    </form>
  );
}
