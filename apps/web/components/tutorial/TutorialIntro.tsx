"use client";

import { Sparkles } from "lucide-react";
import { useRef } from "react";

import Modal, { ModalCancelButton, ModalFooter } from "@/components/common/Modal";

/*
 * Aviso dos tutoriais, uma vez por conta, ao entrar: "Ver os tutoriais"
 * deixa todos ligados; "Ignorar" desliga todos. Fechar pelo X ou Esc
 * conta como ver (o recomendado).
 */
export default function TutorialIntro({ onAnswer }: { onAnswer: (watch: boolean) => void }) {
  const watch = useRef(true);

  return (
    <Modal title="Tutoriais" size="sm" onClose={() => onAnswer(watch.current)}>
      <div className="flex flex-col gap-4 px-4 py-5 sm:px-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-danger">
          <Sparkles size={16} aria-hidden="true" />
          Altamente recomendados
        </p>
        <p className="text-sm leading-relaxed text-contrast/85">
          Cada parte do Rainbound tem um tutorial curto que mostra o que dá para fazer ali. Ele aparece
          só uma vez, na primeira visita a cada parte do site.
        </p>
        <p className="text-xs text-contrast/65">
          Se preferir ignorar, dá para ligar de novo quando quiser em Configurações → Tutoriais.
        </p>
      </div>

      <ModalFooter className="justify-end">
        <ModalCancelButton onClick={() => (watch.current = false)}>Ignorar</ModalCancelButton>
        <ModalCancelButton
          onClick={() => (watch.current = true)}
          className="btn-shelf bg-danger text-primary hover:bg-contrast"
        >
          Ver os tutoriais
        </ModalCancelButton>
      </ModalFooter>
    </Modal>
  );
}
