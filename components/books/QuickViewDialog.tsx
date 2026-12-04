"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

/*
 * Moldura das janelas rápidas (BookQuickView, a do livro; VolumeQuickView,
 * a de um volume do Explorar): <dialog> modal com o botão de fechar, que
 * fecha com Esc ou clicando fora. Vai para o <body> por portal: os widgets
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={label}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(40rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim"
    >
      <div className="relative flex max-h-[90dvh] flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-2 top-2 z-10 flex size-10 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
        >
          <X size={18} />
        </button>

        {children}
      </div>
    </dialog>,
    document.body,
  );
}
