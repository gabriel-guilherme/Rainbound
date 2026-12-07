"use client";

import { Heart } from "lucide-react";
import { useAnimate, useReducedMotion } from "motion/react";
import { useState, useTransition } from "react";

import SlidingNumber from "@/components/common/SlidingNumber";

type LikeResult = { liked: boolean; likes: number } | null;

type LikeButtonProps = {
  /* Curte ou descurte no servidor; null é falha. */
  toggle: () => Promise<LikeResult>;
  initial: { likes: number; liked: boolean };
  canLike: boolean;
  size?: "sm" | "lg";
  subject?: string;
};

const smallClass =
  "inline-flex min-h-7 cursor-pointer items-center gap-1 px-1 tabular-nums transition-colors disabled:cursor-default";

/*
 * Curtida de uma atividade ou de um comentário. Muda na hora e confirma
 * com o servidor (volta se falhar). Quem não pode curtir vê só quantas
 * curtidas há (nada, no "sm", quando não há nenhuma). Ao curtir, o
 * coração dá um pulo; o número troca deslizando (SlidingNumber).
 */
export default function LikeButton({ toggle, initial, canLike, size = "sm", subject = "atividade" }: LikeButtonProps) {
  const [likes, setLikes] = useState(initial.likes);
  const [liked, setLiked] = useState(initial.liked);
  const [isPending, startTransition] = useTransition();
  const [heartRef, animate] = useAnimate<HTMLSpanElement>();
  const reduceMotion = useReducedMotion();
  const iconSize = size === "lg" ? 16 : 13;

  function handleClick() {
    const next = !liked;

    setLiked(next);
    setLikes((count) => count + (next ? 1 : -1));
    if (next && !reduceMotion && heartRef.current) {
      animate(heartRef.current, { scale: [1, 1.4, 1] }, { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] });
    }
    startTransition(async () => {
      try {
        const result = await toggle();

        if (!result) throw new Error();
        setLiked(result.liked);
        setLikes(result.likes);
      } catch {
        setLiked(!next);
        setLikes((count) => count + (next ? -1 : 1));
      }
    });
  }

  if (!canLike) {
    if (size === "lg") {
      return (
        <span className="inline-flex items-center gap-2 text-sm text-contrast/70 tabular-nums">
          <Heart size={iconSize} aria-hidden="true" />
          {likes === 0 ? "Nenhuma curtida ainda" : likes === 1 ? "1 curtida" : `${likes} curtidas`}
        </span>
      );
    }

    return likes > 0 ? (
      <span className="inline-flex items-center gap-1 px-1 tabular-nums" aria-label={`${likes} curtidas`}>
        <Heart size={iconSize} aria-hidden="true" />
        {likes}
      </span>
    ) : null;
  }

  const heart = (
    <span ref={heartRef} aria-hidden="true" className="inline-flex">
      <Heart size={iconSize} fill={liked ? "currentColor" : "none"} />
    </span>
  );

  if (size === "lg") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-pressed={liked}
        className={`btn-shelf gap-2 tabular-nums ${liked ? "bg-danger text-primary hover:bg-contrast" : "bg-secondary text-contrast hover:bg-danger hover:text-primary"}`}
      >
        {heart}
        {liked ? "Curtido" : "Curtir"}
        {likes > 0 && (
          <span className="opacity-80">
            · <SlidingNumber value={likes} />
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={liked}
      aria-label={liked ? `Descurtir ${subject} (${likes})` : `Curtir ${subject} (${likes})`}
      className={`${smallClass} ${liked ? "font-semibold text-danger" : "hover:text-danger"}`}
    >
      {heart}
      {likes > 0 && <SlidingNumber value={likes} />}
    </button>
  );
}
