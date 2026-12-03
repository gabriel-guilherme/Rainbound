"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useActionState } from "react";

import { addWorkToShelf, type ShelfActionState } from "@/app/(main)/explorar/actions";
import { SubmitButton } from "@/components/common/SubmitButton";

/*
 * "Quero ler" do Explorar: põe a obra na estante (um volume, na série da
 * pessoa). Se a pessoa já tem, vira um link para o exemplar dela, com o
 * status. Um aviso (volume ocupado) aparece embaixo do botão.
 */
export default function WantToReadButton({
  workId,
  mine,
  className = "",
}: {
  workId: number;
  mine: { href: string; label: string } | null;
  /* Largura (ex.: "w-full sm:w-auto" no destaque do celular). */
  className?: string;
}) {
  const [state, action] = useActionState<ShelfActionState, FormData>(addWorkToShelf, {});

  if (mine) {
    return (
      <Link
        href={mine.href}
        className={`btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 ${className}`}
      >
        {/* Celular (meia largura no destaque): um check no lugar de "Na estante ·". */}
        <Check size={16} aria-hidden="true" className="shrink-0 sm:hidden" />
        <span className="truncate">
          <span className="max-sm:sr-only">Na estante · </span>
          {mine.label}
        </span>
      </Link>
    );
  }

  return (
    <form action={action} className={className}>
      <input type="hidden" name="workId" value={workId} />
      <SubmitButton pendingLabel="Colocando..." className="w-full">
        + Quero ler
      </SubmitButton>
      {state.error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
