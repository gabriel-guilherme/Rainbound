"use client";

import { useRef } from "react";

import { confirmDialog } from "./confirmDialog";

type ConfirmSubmitButtonProps = {
  /* A pergunta (título da janela). */
  message: string;
  /* Explicação embaixo da pergunta. */
  detail?: string;
  /* Botão que confirma; padrão: o texto do próprio botão. */
  confirmLabel?: string;
  danger?: boolean;
  className?: string;
  children: React.ReactNode;
};

/*
 * Botão de envio que pede confirmação (janela do app, confirmDialog) antes
 * de mandar o formulário. Confirmado, clica de novo nele mesmo: o envio
 * sai com este botão (e o formAction dele, se tiver).
 */
export default function ConfirmSubmitButton({
  message,
  detail,
  confirmLabel,
  danger,
  className = "",
  children,
}: ConfirmSubmitButtonProps) {
  const confirmed = useRef(false);

  return (
    <button
      type="submit"
      onClick={(event) => {
        if (confirmed.current) {
          confirmed.current = false;
          return;
        }

        event.preventDefault();

        const button = event.currentTarget;

        confirmDialog({
          title: message,
          message: detail,
          confirmLabel: confirmLabel ?? (typeof children === "string" ? children : undefined),
          danger,
        }).then((ok) => {
          if (!ok) return;

          confirmed.current = true;
          button.click();
        });
      }}
      className={className}
    >
      {children}
    </button>
  );
}
