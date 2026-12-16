"use client";

import { Eye, Lock } from "lucide-react";
import { useState, useTransition } from "react";

import { setBookPrivacy } from "@/app/(main)/library/[id]/actions";

/*
 * Interruptor da página do livro: privado (só o dono vê) ou visível para
 * quem abre o perfil. Salva na hora; volta atrás se der erro.
 */
export default function BookPrivacyToggle({
  bookId,
  initialPrivate,
}: {
  bookId: number;
  initialPrivate: boolean;
}) {
  const [isPrivate, setIsPrivate] = useState(initialPrivate);
  const [error, setError] = useState(false);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !isPrivate;

    setIsPrivate(next);
    setError(false);

    startTransition(async () => {
      try {
        await setBookPrivacy(bookId, next);
      } catch {
        setIsPrivate(!next);
        setError(true);
      }
    });
  }

  const Icon = isPrivate ? Lock : Eye;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={isPrivate}
        onClick={toggle}
        disabled={isPending}
        title={isPrivate ? "Só você vê este livro" : "Aparece no seu perfil para os outros"}
        className={`inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-medium transition-colors disabled:cursor-wait ${
          isPrivate
            ? "bg-interaction text-primary hover:bg-contrast"
            : "text-contrast/70 ring-1 ring-inset ring-contrast/25 hover:bg-contrast/10 hover:text-contrast"
        }`}
      >
        <Icon size={14} aria-hidden="true" />
        {isPrivate ? "Privado" : "Visível no perfil"}
      </button>

      {error && <span className="text-xs text-danger">Não foi possível salvar.</span>}
    </div>
  );
}
