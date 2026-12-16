import type { Bookmark, ReaderProgress } from "@/components/reader/readerTypes";
import type { ContentType, FileFormat } from "@rainbound/db/enums";
import type { ReaderPreferences } from "@rainbound/core/preferences/rules";
import type { StreakSummary } from "@rainbound/core/streak/rules";

import { deleteDatabase, getAll, getItem, isOfflineStorageSupported, withStores } from "./db";

/*
 * Livros baixados para ler sem internet (só no navegador). O arquivo fica
 * na tabela `files` do IndexedDB; o resto (título, capa, progresso,
 * marcadores, configurações do leitor) em `books`. O leitor offline abre
 * com esses dados e grava neles o que muda (a fila sobe depois). Baixar
 * fica em download.ts; as mudanças na cópia local, em localState.ts.
 */

/* O que o servidor entrega para baixar um livro (getOfflineBookPackage). */
export type OfflineBookPackage = {
  id: number;
  title: string;
  format: FileFormat;
  type: ContentType;
  /* URL assinada do arquivo: o caminho identifica o arquivo (lib/books/cache.ts). */
  fileUrl: string;
  fileSize: number | null;
  coverUrl: string | null;
  progress: ReaderProgress | null;
  bookmarks: Bookmark[];
  preferences: ReaderPreferences | null;
  streak: StreakSummary;
};

export type OfflineBook = Omit<OfflineBookPackage, "coverUrl" | "fileSize"> & {
  size: number;
  cover: Blob | null;
  downloadedAt: number;
};

/// Avisos de mudança (esta aba e as outras)

const CHANNEL_NAME = "rainbound-offline";
const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function getChannel() {
  if (!channel && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => listeners.forEach((listener) => listener());
  }

  return channel;
}

export function subscribeOfflineBooks(listener: () => void) {
  getChannel();
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function emitChange() {
  listeners.forEach((listener) => listener());
  getChannel()?.postMessage("change");
}

/// Consulta

export async function listOfflineBooks() {
  if (!isOfflineStorageSupported()) return [];

  const books = await getAll<OfflineBook>("books");

  return books.sort((a, b) => b.downloadedAt - a.downloadedAt);
}

export async function getOfflineBook(bookId: number) {
  if (!isOfflineStorageSupported()) return undefined;

  return getItem<OfflineBook>("books", bookId);
}

/* O arquivo, se este caminho foi o baixado (arquivo trocado = caminho novo). */
export async function getOfflineFile(bookId: number, bookUrl: string) {
  if (!isOfflineStorageSupported()) return null;

  try {
    const book = await getOfflineBook(bookId);

    if (!book || filePath(book.fileUrl) !== filePath(bookUrl)) return null;

    const file = await getItem<Blob>("files", bookId);

    return file ? await file.arrayBuffer() : null;
  } catch {
    return null;
  }
}

function filePath(url: string) {
  try {
    return new URL(url, "http://local").pathname;
  } catch {
    return url;
  }
}

/// Remover

export async function removeOfflineBook(bookId: number) {
  await withStores(["books", "files"], (store) => {
    store("files").delete(bookId);
    store("books").delete(bookId);
  });

  emitChange();
}

/* Sai da conta: apaga livros, fila e o cache das capas. */
export async function clearOfflineData() {
  if (isOfflineStorageSupported()) await deleteDatabase();

  try {
    await caches?.delete("covers");
  } catch {
    /* Sem Cache API. */
  }

  emitChange();
}

/// Espaço

/* Espaço ocupado pelos livros e quanto o navegador ainda deixa usar. */
export async function getStorageEstimate() {
  try {
    const estimate = await navigator.storage?.estimate();

    return estimate ? { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 } : null;
  } catch {
    return null;
  }
}
