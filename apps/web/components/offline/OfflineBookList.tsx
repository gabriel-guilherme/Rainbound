"use client";

import { CloudOff } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import BackLink from "@/components/common/BackLink";
import EmptyNote from "@/components/common/EmptyNote";
import { formatStorageSize } from "@rainbound/core/books/files";
import { getStorageEstimate, removeOfflineBook } from "@/lib/offline/books";
import { discardPending, listPendingBooks, type PendingBook } from "@/lib/offline/queue";

import OfflineBookItem from "./OfflineBookItem";
import PendingBookItem from "./PendingBookItem";
import PendingChanges from "./PendingChanges";
import { describePending } from "./pendingText";
import { useOfflineBooks } from "./useOfflineBooks";
import { useOnlineStatus } from "./useOnlineStatus";

/*
 * Lista dos livros baixados (página /offline): aviso de sem internet,
 * mudanças esperando para subir, os livros e o espaço ocupado.
 */
export default function OfflineBookList({ onRead }: { onRead: (bookId: number) => void }) {
  const books = useOfflineBooks();
  const isOnline = useOnlineStatus();
  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null>(null);
  const [pending, setPending] = useState<PendingBook[]>([]);

  const refreshStatus = useCallback(() => {
    void getStorageEstimate().then(setEstimate);
    void listPendingBooks().then(setPending, () => setPending([]));
  }, []);

  useEffect(() => {
    refreshStatus();

    /* A leitura em outra aba pode ter posto mudanças na fila. */
    window.addEventListener("focus", refreshStatus);

    return () => window.removeEventListener("focus", refreshStatus);
  }, [refreshStatus, books, isOnline]);

  /* Os com leituras esperando aparecem na seção deles. */
  const synced = books?.filter((book) => !pending.some((item) => item.bookId === book.id)) ?? [];
  const totalSize = books?.reduce((sum, book) => sum + book.size, 0) ?? 0;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-6 px-4 pb-10 pt-[calc(1.5rem+env(safe-area-inset-top))] sm:px-6">
      <header className="flex flex-col gap-2">
        {isOnline && <BackLink href="/library">Biblioteca</BackLink>}

        <h1 className="title-shelf text-5xl">Livros no aparelho</h1>

        {isOnline ? (
          <p className="text-sm text-contrast/70">
            Livros que você baixou para ler sem internet.
          </p>
        ) : (
          <p className="flex items-start gap-2 bg-primary px-4 py-3 text-sm text-contrast/80">
            <CloudOff size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            Você está sem internet. Estes livros estão guardados neste aparelho; o que você ler
            sobe para a sua conta quando a conexão voltar.
          </p>
        )}
      </header>

      {books !== null && pending.length > 0 && (
        <PendingChanges isOnline={isOnline} onSynced={refreshStatus}>
          {pending.map((item) => {
            const book = books.find(({ id }) => id === item.bookId);

            return book ? (
              <OfflineBookItem
                key={item.bookId}
                book={book}
                pendingText={describePending(item)}
                onRead={() => onRead(book.id)}
                onRemove={() => void removeOfflineBook(book.id)}
              />
            ) : (
              <PendingBookItem
                key={item.bookId}
                pending={item}
                isOnline={isOnline}
                onDiscard={() => void discardPending(item.bookId).then(refreshStatus)}
              />
            );
          })}
        </PendingChanges>
      )}

      {books === null ? null : books.length === 0 ? (
        <EmptyNote>
          Nenhum livro baixado ainda. Na página de um livro com arquivo, toque em
          &quot;Baixar para ler offline&quot;.
        </EmptyNote>
      ) : synced.length === 0 ? null : (
        <ul className="flex flex-col gap-3">
          {synced.map((book) => (
            <OfflineBookItem
              key={book.id}
              book={book}
              onRead={() => onRead(book.id)}
              onRemove={() => void removeOfflineBook(book.id)}
            />
          ))}
        </ul>
      )}

      {books !== null && books.length > 0 && (
        <p className="text-xs text-contrast/60">
          {books.length === 1 ? "1 livro" : `${books.length} livros`}, {formatStorageSize(totalSize)}
          {estimate && estimate.quota > 0 && (
            <> · o navegador ainda deixa usar cerca de {formatStorageSize(Math.max(estimate.quota - estimate.usage, 0))}</>
          )}
        </p>
      )}
    </main>
  );
}
