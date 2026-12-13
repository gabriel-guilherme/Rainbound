"use client";

import { useRouter } from "next/navigation";
import { type ReactNode } from "react";

import Modal from "@/components/common/Modal";

type FollowsModalProps = {
  title: ReactNode;
  tabs: ReactNode;
  children: ReactNode;
};

/*
 * Modal das listas de seguidores e seguindo, por cima do perfil. Aberto
 * pela rota interceptada (app/(main)/u/[username]/@modal); fechar (X, Esc
 * ou clique fora) volta no histórico, para o endereço do perfil.
 */
export default function FollowsModal({ title, tabs, children }: FollowsModalProps) {
  const router = useRouter();

  return (
    <Modal title={title} size="md" fullOnMobile closeOnBackdrop onClose={() => router.back()}>
      <div className="border-b border-contrast/10 px-4 py-3 sm:px-5">{tabs}</div>

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">{children}</div>
    </Modal>
  );
}
