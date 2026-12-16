"use client";

import Link from "next/link";
import { useActionState } from "react";

import { addSeriesToShelf, type ShelfActionState } from "@/app/(main)/explorar/actions";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import { loginHref } from "@rainbound/core/auth/links";
import { seriesHref } from "@rainbound/core/works/rules";

/*
 * "+ Série na estante" do Explorar: cria a série da pessoa ligada à
 * compartilhada, sem volumes (eles se preenchem na página da série). Para
 * o visitante, leva ao login, que volta para a página da série.
 */
export default function AddSeriesButton({
  workSeriesId,
  guest = false,
  className = "",
}: {
  workSeriesId: number;
  guest?: boolean;
  className?: string;
}) {
  const [state, action] = useActionState<ShelfActionState, FormData>(addSeriesToShelf, {});

  if (guest) {
    return (
      <Link
        href={loginHref(seriesHref(workSeriesId))}
        className={`btn-shelf bg-danger text-primary hover:bg-contrast ${className}`}
      >
        + Série na estante
      </Link>
    );
  }

  return (
    <form action={action} className={className}>
      <input type="hidden" name="workSeriesId" value={workSeriesId} />
      <SubmitButton pendingLabel="Colocando..." className="w-full">
        + Série na estante
      </SubmitButton>
      <FormError message={state.error} size="xs" className="mt-1.5" />
    </form>
  );
}
