"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useActionState, useState } from "react";

import { addWorkToShelf, type ShelfActionState } from "@/app/(main)/explorar/actions";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import { loginHref } from "@rainbound/core/auth/links";
import { workHref } from "@rainbound/core/works/rules";

/*
 * "Quero ler" do Explorar: põe a obra na estante (um volume, na série da
 * pessoa). Se a pessoa já tem, vira um link para o exemplar dela, com o
 * status. Um aviso (volume ocupado) aparece embaixo do botão. Para o
 * visitante, leva ao login, que volta para a página da obra. Logo depois
 * de pôr na estante, um check se desenha no botão (DrawnCheck).
 */

/* Check que se desenha (o traço do Check do lucide), ao virar "Na estante" nesta tela. */
function DrawnCheck() {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1], delay: 0.05 }}
      />
    </svg>
  );
}
export default function WantToReadButton({
  workId,
  mine,
  guest = false,
  className = "",
}: {
  workId: number;
  mine: { href: string; label: string } | null;
  guest?: boolean;
  /* Largura (ex.: "w-full sm:w-auto" no destaque do celular). */
  className?: string;
}) {
  const [state, action] = useActionState<ShelfActionState, FormData>(addWorkToShelf, {});
  /* Já estava na estante ao abrir: o check fica parado. */
  const [hadIt] = useState(mine !== null);

  if (guest) {
    return (
      <Link href={loginHref(workHref(workId))} className={`btn-shelf bg-danger text-primary hover:bg-contrast ${className}`}>
        + Quero ler
      </Link>
    );
  }

  if (mine) {
    return (
      <Link
        href={mine.href}
        className={`btn-shelf text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 ${className}`}
      >
        {/* Celular (meia largura no destaque): um check no lugar de "Na estante ·". Recém-posta, o check se desenha em qualquer tela. */}
        {hadIt ? <Check size={16} aria-hidden="true" className="shrink-0 sm:hidden" /> : <DrawnCheck />}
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
      <FormError message={state.error} size="xs" className="mt-1.5" />
    </form>
  );
}
