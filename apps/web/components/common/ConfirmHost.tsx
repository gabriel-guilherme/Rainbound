"use client";

import { useEffect, useRef, useState } from "react";

import { registerConfirmHost, type ConfirmRequest } from "./confirmDialog";
import Modal, { ModalCancelButton, ModalFooter } from "./Modal";

/*
 * Mostra os pedidos de confirmDialog() na janela do app (no layout raiz).
 * Um pedido novo com outro aberto responde "não" ao antigo.
 */
export default function ConfirmHost() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const confirmed = useRef(false);

  useEffect(
    () =>
      registerConfirmHost((next) => {
        setRequest((current) => {
          current?.resolve(false);
          return next;
        });
      }),
    [],
  );

  if (!request) return null;

  const danger = request.danger ?? true;

  return (
    <Modal
      key={request.title}
      title={request.title}
      size="sm"
      closeOnBackdrop
      onClose={() => {
        request.resolve(confirmed.current);
        confirmed.current = false;
        setRequest(null);
      }}
    >
      {request.message && (
        <p className="whitespace-pre-line px-4 py-5 text-sm leading-relaxed text-contrast/80 sm:px-5">
          {request.message}
        </p>
      )}

      <ModalFooter className="justify-end">
        <ModalCancelButton onClick={() => (confirmed.current = false)} />
        <ModalCancelButton
          onClick={() => (confirmed.current = true)}
          className={`btn-shelf ${danger ? "bg-danger text-primary hover:bg-contrast" : "bg-interaction text-primary hover:bg-contrast"}`}
        >
          {request.confirmLabel ?? "Confirmar"}
        </ModalCancelButton>
      </ModalFooter>
    </Modal>
  );
}
