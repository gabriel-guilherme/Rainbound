"use client";

import { type ReactNode } from "react";
import { createPortal } from "react-dom";

import { ModalCloseButton, modalClass, useModalExit, useShowModal } from "@/components/common/Modal";

/*
 * Moldura das janelas rápidas (BookQuickView, a do livro; VolumeQuickView,
 * a de um volume do Explorar): <dialog> modal com o botão de fechar, que
 * fecha (saindo animada) com Esc ou clicando fora. Vai para o <body> por portal: os widgets
 * têm zoom e transform que deformariam o <dialog>.
 */
export default function QuickViewDialog({
  label,
  busy = false,
  onClose,
  children,
}: {
  label: string;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useShowModal();
  const close = useModalExit(dialogRef, onClose);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={label}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={modalClass("md")}
    >
      <div className="relative flex max-h-[90dvh] flex-col">
        <ModalCloseButton onClick={close} className="absolute right-2 top-2 z-10" />

        {children}
      </div>
    </dialog>,
    document.body,
  );
}
