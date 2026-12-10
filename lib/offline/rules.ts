import type { Bookmark, ReaderProgress } from "@/components/reader/readerTypes";

/*
 * Leitura offline (compartilhado entre o navegador e o servidor): a página
 * que abre sem internet, o endereço da sincronização e o formato das
 * mudanças feitas sem internet.
 */

/* Página que o service worker mostra sem internet (precache). */
export const OFFLINE_PATH = "/offline";

/* Recebe as mudanças feitas offline e devolve o estado dos livros baixados. */
export const OFFLINE_SYNC_ENDPOINT = "/api/offline-sync";

/* Limites de um envio (a fila junta o progresso de cada livro numa entrada só). */
export const MAX_SYNC_OPS = 500;
export const MAX_SYNC_BOOKS = 200;

/*
 * Mudança feita no leitor sem internet, esperando para subir. `at`: quando
 * aconteceu (ms), para o "Salvar aqui" não passar por cima de um progresso
 * mais novo salvo em outro aparelho.
 *
 * Marcador criado offline tem id negativo (`tempId`) até subir; renomear ou
 * apagar um desses mexe direto na criação que está na fila.
 */
export type OfflineOp =
  | { kind: "progress"; bookId: number; progress: ReaderProgress; force: boolean; at: number }
  | { kind: "bookmark-create"; bookId: number; tempId: number; name: string; progress: ReaderProgress; at: number }
  | { kind: "bookmark-rename"; bookId: number; bookmarkId: number; name: string; at: number }
  | { kind: "bookmark-delete"; bookId: number; bookmarkId: number; at: number };

export type OfflineSyncRequest = {
  ops: OfflineOp[];
  /* Livros baixados no aparelho: a resposta traz o progresso e os marcadores deles. */
  bookIds: number[];
};

/* Estado de um livro baixado; null quando ele não existe mais (ou não é da pessoa). */
export type OfflineBookState = { progress: ReaderProgress | null; bookmarks: Bookmark[] } | null;

export type OfflineSyncResponse = {
  books: Record<number, OfflineBookState>;
};
