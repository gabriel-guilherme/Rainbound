"use client";

import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

const SIZES = {
  sm: "w-[min(32rem,calc(100vw-2rem))]",
  md: "w-[min(40rem,calc(100vw-2rem))]",
  lg: "w-[min(48rem,calc(100vw-2rem))]",
  xl: "w-[min(72rem,calc(100vw-2rem))]",
} as const;

export type ModalSize = keyof typeof SIZES;

/* Tempo da saída (.modal-frame[data-closing]), caso o animationend não chegue. */
const EXIT_MS = 160;

/* Moldura de toda janela: fundo, sombra dura, o véu atrás e a entrada animada (.modal-frame). */
export function modalClass(size: ModalSize, fullOnMobile = false) {
  return [
    "modal-frame m-auto bg-primary p-0 text-contrast shadow-hard-lg backdrop:bg-scrim",
    SIZES[size],
    fullOnMobile ? "max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none" : "",
  ].join(" ");
}

/* Abre o <dialog> como modal ao montar (a janela existe enquanto está aberta). */
export function useShowModal() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;

    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return ref;
}

/*
 * Fecha com a saída animada: marca a janela (data-closing), espera a
 * animação e só então chama `onClosed` (quem usa desmonta a janela ou
 * fecha o <dialog>). Fechar sem passar por aqui (ex.: desmontar depois de
 * salvar) fecha na hora.
 */
export function useModalExit(ref: RefObject<HTMLDialogElement | null>, onClosed: () => void) {
  return useCallback(() => {
    const dialog = ref.current;

    if (!dialog || dialog.dataset.closing !== undefined) return;

    dialog.dataset.closing = "";

    let done = false;

    function finish(event?: AnimationEvent) {
      if (done || (event && event.target !== dialog)) return;

      done = true;
      dialog?.removeEventListener("animationend", finish);
      clearTimeout(timeout);
      onClosed();
    }

    dialog.addEventListener("animationend", finish);
    const timeout = setTimeout(finish, EXIT_MS + 60);
  }, [ref, onClosed]);
}

/* Fechar a janela aberta com a saída animada (dentro de um Modal). */
const ModalCloseContext = createContext<(() => void) | null>(null);

/* Botão "Cancelar" do rodapé: fecha a janela com a saída animada (`onClick` roda antes). */
export function ModalCancelButton({
  className = "btn-shelf btn-outline",
  children = "Cancelar",
  onClick,
}: {
  className?: string;
  children?: ReactNode;
  onClick?: () => void;
}) {
  const close = useContext(ModalCloseContext);

  return (
    <button
      type="button"
      onClick={() => {
        onClick?.();
        close?.();
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export function ModalCloseButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fechar"
      className={`flex size-10 shrink-0 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast ${className}`}
    >
      <X size={18} />
    </button>
  );
}

/* Rodapé com os botões, separado por uma linha. Alinhamento fica no uso. */
export function ModalFooter({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`flex shrink-0 flex-wrap items-center gap-2 border-t border-contrast/10 px-4 py-3.5 sm:px-5 ${className}`}>
      {children}
    </div>
  );
}

type ModalProps = {
  title: ReactNode;
  /* Linha pequena sob o título. */
  description?: ReactNode;
  onClose: () => void;
  size?: ModalSize;
  /* Tela inteira no celular (listas longas). */
  fullOnMobile?: boolean;
  /* Clicar fora fecha; fica desligado onde se perderia o que foi digitado. */
  closeOnBackdrop?: boolean;
  children: ReactNode;
};

/*
 * Janela modal: cabeçalho com título e X, e o conteúdo, que cuida da
 * própria rolagem (`min-h-0 flex-1 overflow-y-auto`) e do rodapé
 * (`ModalFooter`). Montar só quando aberta; Esc, o X, o clique fora e o
 * ModalCancelButton saem animando e depois chamam `onClose`, e quem usa a
 * desmonta.
 */
export default function Modal({
  title,
  description,
  onClose,
  size = "sm",
  fullOnMobile = false,
  closeOnBackdrop = false,
  children,
}: ModalProps) {
  const dialogRef = useShowModal();
  const titleId = useId();
  const close = useModalExit(dialogRef, onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) close();
      }}
      className={modalClass(size, fullOnMobile)}
    >
      <div className={`flex max-h-[90dvh] flex-col ${fullOnMobile ? "h-full max-sm:max-h-none" : ""}`}>
        <div
          className={`flex shrink-0 justify-between gap-3 border-b border-contrast/10 px-4 py-3.5 sm:px-5 ${description ? "items-start" : "items-center"}`}
        >
          <div className="min-w-0">
            <h2 id={titleId} className="title-shelf text-3xl">
              {title}
            </h2>
            {description && <p className="mt-1 text-xs text-contrast/60">{description}</p>}
          </div>

          <ModalCloseButton onClick={close} />
        </div>

        <ModalCloseContext value={close}>{children}</ModalCloseContext>
      </div>
    </dialog>
  );
}
