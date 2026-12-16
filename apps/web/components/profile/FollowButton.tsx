"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";

import { setFollowing } from "@/app/profile/actions";
import FormError from "@/components/common/FormError";

type FollowButtonProps = {
  userId: string;
  name: string;
  following: boolean;
  size?: "md" | "sm";
  onColor?: boolean;
  /* Texto antes de seguir (ex.: "Seguir de volta", nas notificações). */
  followLabel?: string;
};

/*
 * "Seguir" / "Seguindo". Muda na hora e desfaz se o servidor recusar.
 * Seguindo, o hover mostra "Deixar de seguir". O texto troca deslizando
 * de baixo para cima.
 */
export default function FollowButton({
  userId,
  name,
  following,
  size = "md",
  onColor = false,
  followLabel = "Seguir",
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(following);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !isFollowing;

    setIsFollowing(next);
    setError("");

    startTransition(async () => {
      const result = await setFollowing({ userId, follow: next });

      if (result.error) {
        setIsFollowing(!next);
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={isPending}
        aria-pressed={isFollowing}
        aria-label={isFollowing ? `Deixar de seguir ${name}` : `Seguir ${name}`}
        className={[
          "group btn-shelf relative cursor-pointer overflow-hidden disabled:cursor-wait",
          size === "sm" ? "px-3 py-1.5 text-sm" : "",
          onColor
            ? isFollowing
              ? "bg-darkest/25 text-current hover:bg-darkest/45"
              : "bg-primary text-contrast hover:bg-darkest"
            : isFollowing
              ? "text-contrast ring-2 ring-inset ring-contrast/25 hover:text-danger hover:ring-danger/60"
              : "bg-danger text-primary hover:bg-contrast",
        ].join(" ")}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={isFollowing ? "following" : "follow"}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {isFollowing ? (
              <>
                <span className="group-hover:hidden">Seguindo</span>
                <span className="hidden group-hover:inline">Deixar de seguir</span>
              </>
            ) : (
              followLabel
            )}
          </motion.span>
        </AnimatePresence>
      </button>

      <FormError message={error} size="xs" />
    </div>
  );
}
