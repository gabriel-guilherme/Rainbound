"use client";

import { useActionState } from "react";

import { addSeriesToShelf, type ShelfActionState } from "@/app/(main)/explorar/actions";
import { SubmitButton } from "@/components/common/SubmitButton";

/*
 * "+ Série na estante" do Explorar: cria a série da pessoa ligada à
 * compartilhada, sem volumes (eles se preenchem na página da série).
 */
export default function AddSeriesButton({ workSeriesId, className = "" }: { workSeriesId: number; className?: string }) {
  const [state, action] = useActionState<ShelfActionState, FormData>(addSeriesToShelf, {});

  return (
    <form action={action} className={className}>
      <input type="hidden" name="workSeriesId" value={workSeriesId} />
      <SubmitButton pendingLabel="Colocando..." className="w-full">
        + Série na estante
      </SubmitButton>
      {state.error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
