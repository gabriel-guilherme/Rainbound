import { emitChange, type OfflineBook, type OfflineBookPackage } from "./books";
import { withStores } from "./db";

/* Baixa um livro (arquivo e capa) para o aparelho, para ler sem internet. */

export class OfflineDownloadError extends Error {
  constructor(
    public reason: "network" | "quota",
    cause?: unknown,
  ) {
    super(reason === "quota" ? "Sem espaço no aparelho." : "Não foi possível baixar o arquivo.", {
      cause,
    });
  }
}

function isQuotaError(error: unknown) {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

/* Baixa com progresso (0 a 1) quando o tamanho é conhecido. */
async function downloadFile(url: string, expectedSize: number | null, onProgress?: (ratio: number) => void) {
  let response: Response;

  try {
    response = await fetch(url);
  } catch (error) {
    throw new OfflineDownloadError("network", error);
  }

  if (!response.ok) {
    throw new OfflineDownloadError("network", `O storage respondeu ${response.status}.`);
  }

  const total = Number(response.headers.get("Content-Length")) || expectedSize || 0;

  if (!response.body || !total || !onProgress) return response.blob();

  const reader = response.body.getReader();
  const chunks: BlobPart[] = [];
  let received = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();

      if (done) break;

      chunks.push(value);
      received += value.byteLength;
      onProgress(Math.min(received / total, 1));
    }
  } catch (error) {
    throw new OfflineDownloadError("network", error);
  }

  return new Blob(chunks);
}

/* Capa otimizada pelo Next (mesma origem, sem problema de CORS). Falhou: sem capa. */
async function downloadCover(coverUrl: string | null) {
  if (!coverUrl) return null;

  try {
    const response = await fetch(`/_next/image?url=${encodeURIComponent(coverUrl)}&w=384&q=75`);

    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
}

/*
 * Pede ao navegador para não apagar os dados quando faltar espaço (alguns
 * perguntam à pessoa; instalado como app, costuma ser aceito sozinho).
 */
async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* Sem a API: segue sem pedir. */
  }
}

export async function saveOfflineBook(
  pkg: OfflineBookPackage,
  onProgress?: (ratio: number) => void,
) {
  const [file, cover] = await Promise.all([
    downloadFile(pkg.fileUrl, pkg.fileSize, onProgress),
    downloadCover(pkg.coverUrl),
  ]);

  await requestPersistence();

  const book: OfflineBook = {
    id: pkg.id,
    title: pkg.title,
    format: pkg.format,
    type: pkg.type,
    fileUrl: pkg.fileUrl,
    progress: pkg.progress,
    bookmarks: pkg.bookmarks,
    preferences: pkg.preferences,
    streak: pkg.streak,
    size: file.size,
    cover,
    downloadedAt: Date.now(),
  };

  try {
    await withStores(["books", "files"], (store) => {
      store("files").put(file, book.id);
      store("books").put(book);
    });
  } catch (error) {
    throw isQuotaError(error) ? new OfflineDownloadError("quota", error) : error;
  }

  emitChange();
}
