import { Directory, File, Paths } from "expo-file-system";

/*
 * Arquivo do livro no aparelho. Baixa pela URL assinada que a API entrega
 * (vale 1 hora) para o cache do app e reaproveita nas próximas aberturas;
 * trocar o arquivo do livro muda o nome (o `filePath` é novo a cada envio),
 * e a cópia antiga sai. O sistema pode limpar o cache quando faltar espaço:
 * aí o livro baixa de novo. Livros para ler sem internet (etapa offline)
 * vão para uma pasta própria, fora do cache.
 */

const ROOT = new Directory(Paths.cache, "books");

export type BookFileInfo = { id: number; filePath: string | null };

export type DownloadProgress = { written: number; total: number };

function fileName(book: BookFileInfo) {
  const stored = book.filePath?.split("/").pop() ?? "livro";

  return `${book.id}-${stored}`;
}

function ensureRoot() {
  if (!ROOT.exists) ROOT.create({ intermediates: true, idempotent: true });
}

/* Cópias de outros arquivos deste livro (o arquivo foi trocado) e downloads pela metade. */
function removeStale(book: BookFileInfo, keep: string) {
  for (const item of ROOT.list()) {
    if (item instanceof File && item.name.startsWith(`${book.id}-`) && item.name !== keep) {
      try {
        item.delete();
      } catch {
        /* Em uso ou já removido: fica para a próxima. */
      }
    }
  }
}

/* O arquivo do livro já baixado, ou null. */
export function cachedBookFile(book: BookFileInfo) {
  ensureRoot();

  const file = new File(ROOT, fileName(book));

  return file.exists && file.size > 0 ? file : null;
}

/*
 * O arquivo no aparelho: o guardado, ou baixado agora (com o andamento).
 * Baixa num `.part` e só renomeia no fim, para um download interrompido
 * nunca parecer um arquivo inteiro.
 */
export async function getBookFile(book: BookFileInfo, url: string, onProgress?: (progress: DownloadProgress) => void, signal?: AbortSignal) {
  const cached = cachedBookFile(book);

  if (cached) return cached;

  const name = fileName(book);
  const partial = new File(ROOT, `${name}.part`);

  removeStale(book, name);
  if (partial.exists) partial.delete();

  await File.downloadFileAsync(url, partial, {
    idempotent: true,
    signal,
    onProgress: onProgress ? ({ bytesWritten, totalBytes }) => onProgress({ written: bytesWritten, total: totalBytes }) : undefined,
  });

  partial.rename(name);

  return new File(ROOT, name);
}

/* Pasta de trabalho de um livro (páginas extraídas do CBZ), apagada junto com a cópia antiga. */
export function bookWorkDirectory(book: BookFileInfo, kind: string) {
  const directory = new Directory(Paths.cache, kind, fileName(book));

  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });

  return directory;
}
