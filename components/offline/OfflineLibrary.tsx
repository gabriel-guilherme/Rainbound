"use client";

import { useSyncExternalStore } from "react";

import OfflineBookList from "./OfflineBookList";
import OfflineReader from "./OfflineReader";

/*
 * Página /offline: os livros baixados no aparelho. É a página que o
 * service worker mostra quando não há internet, e também abre pelo menu
 * da conta ("Livros no aparelho") para ver e remover os baixados.
 *
 * O livro aberto fica no hash (#livro=12): a página é uma só no precache,
 * e o voltar do navegador fecha o leitor.
 */
const HASH_PREFIX = "#livro=";

function readHashBookId() {
  const hash = window.location.hash;

  if (!hash.startsWith(HASH_PREFIX)) return null;

  const id = Number(hash.slice(HASH_PREFIX.length));

  return Number.isInteger(id) && id > 0 ? id : null;
}

function subscribeHash(listener: () => void) {
  window.addEventListener("hashchange", listener);

  return () => window.removeEventListener("hashchange", listener);
}

export default function OfflineLibrary() {
  const openBookId = useSyncExternalStore(subscribeHash, readHashBookId, () => null);

  if (openBookId !== null) {
    return <OfflineReader bookId={openBookId} />;
  }

  return <OfflineBookList onRead={(id) => (window.location.hash = `${HASH_PREFIX}${id}`)} />;
}
