"use client";

import { BookOpen } from "lucide-react";
import Link from "next/link";

import type { PendingBook } from "@/lib/offline/queue";

import OfflineBookCard from "./OfflineBookCard";
import { describePending } from "./pendingText";

/*
 * Livro não baixado com leituras a sincronizar (a internet caiu no leitor
 * normal). "Ler" abre o leitor normal, que precisa de internet; a lixeira
 * descarta as mudanças que não subiram.
 */
export default function PendingBookItem({
  pending,
  isOnline,
  onDiscard,
}: {
  pending: PendingBook;
  isOnline: boolean;
  onDiscard: () => void;
}) {
  return (
    <OfflineBookCard
      title={pending.title ?? "Livro sem título guardado"}
      coverSrc={
        pending.coverUrl && `/_next/image?url=${encodeURIComponent(pending.coverUrl)}&w=384&q=75`
      }
      percentage={pending.progress?.percentage ?? null}
      pendingText={describePending(pending)}
      readAction={
        isOnline ? (
          <Link
            href={`/read/${pending.bookId}`}
            className="btn-shelf bg-danger text-primary hover:bg-contrast"
          >
            <BookOpen size={16} aria-hidden="true" />
            Ler
          </Link>
        ) : (
          <span className="text-xs text-contrast/60">Não baixado: precisa de internet para abrir.</span>
        )
      }
      removeLabel="Descartar mudanças"
      confirmMessage="Descartar as mudanças que ainda não subiram para a sua conta?"
      onRemove={onDiscard}
    />
  );
}
