"use client";

import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  children: React.ReactNode;
  pendingLabel?: string;
  /* Espaçamento e tamanho; a cor fica a do botão principal. */
  className?: string;
};

export function SubmitButton({
  children,
  pendingLabel = "Salvando...",
  className = "mt-2",
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`btn-shelf ${className} bg-danger text-primary hover:bg-contrast disabled:cursor-wait disabled:opacity-60`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
