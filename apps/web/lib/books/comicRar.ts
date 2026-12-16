/*
 * CBR (RAR de imagens) → CBZ, no navegador, antes do envio. O RAR é
 * aberto pelo UnRAR oficial em WebAssembly (node-unrar-js, que lê RAR4 e
 * RAR5) dentro de um worker (comicRarWorker.ts); as páginas seguem a
 * mesma compressão do CBZ (comicCompression.ts). O servidor e o leitor
 * só veem o CBZ.
 *
 * Só é usado com CBR_UPLOAD_ENABLED (files.ts).
 */
import { comicFromEntries, compressComic, type CompressionProgress } from "./comicCompression";
import type { RarWorkerMessage, RarWorkerRequest } from "./comicRarWorker";
import { BOOK_FILE_TYPES } from "@rainbound/core/books/files";

export class ComicRarError extends Error {}

/* Muitos "CBR" são ZIP com a extensão trocada: os 4 primeiros bytes dizem. */
async function isZip(file: File) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());

  return head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
}

function cbzName(fileName: string) {
  return fileName.replace(/\.cbr$/i, "") + ".cbz";
}

/* Abre o RAR no worker e devolve cada arquivo dele (caminho → bytes). */
function readRarEntries(file: File, onExtracted?: (count: number) => void) {
  const worker = new Worker(new URL("./comicRarWorker.ts", import.meta.url), { type: "module" });

  return new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<RarWorkerMessage>) => {
      if (data.type === "progress") {
        onExtracted?.(data.count);
      } else if (data.type === "done") {
        resolve(Object.fromEntries(data.entries));
      } else if (data.reason === "encrypted") {
        reject(new ComicRarError("Este CBR tem senha. Tire a senha ou envie como CBZ."));
      } else if (data.reason === "damaged") {
        const page = data.file ? ` (${data.file.split("/").pop()})` : "";

        reject(new ComicRarError(`Este CBR está corrompido${page}. Baixe o arquivo de novo e envie outra vez.`));
      } else {
        reject(new Error(data.detail));
      }
    };
    worker.onerror = (event) => reject(new Error(event.message));
    worker.postMessage({ file } satisfies RarWorkerRequest);
  }).finally(() => {
    /* Encerra o worker e devolve a memória do WebAssembly. */
    worker.terminate();
  });
}

/*
 * CBZ comprimido a partir de um CBR. Lança ComicRarError com a mensagem
 * para a tela quando não dá para abrir.
 */
export async function convertCbrToCbz(
  file: File,
  onStatus?: (message: string) => void,
): Promise<File> {
  const showProgress = ({ done, total }: CompressionProgress) =>
    onStatus?.(`Otimizando páginas ${done} de ${total}...`);

  if (await isZip(file)) {
    const renamed = new File([file], cbzName(file.name), { type: BOOK_FILE_TYPES.cbz.contentType });

    return compressComic(renamed, showProgress);
  }

  onStatus?.("Abrindo o CBR...");

  let entries: Record<string, Uint8Array>;

  try {
    entries = await readRarEntries(file, (count) => onStatus?.(`Abrindo o CBR (${count} arquivos)...`));
  } catch (error) {
    if (error instanceof ComicRarError) throw error;

    console.error("CBR não abriu:", error);
    throw new ComicRarError(
      "Não foi possível abrir este CBR. Converta para CBZ (por exemplo, no Calibre) e envie de novo.",
    );
  }

  try {
    return await comicFromEntries(entries, cbzName(file.name), showProgress);
  } catch {
    throw new ComicRarError("Nenhuma página de imagem encontrada neste CBR.");
  }
}
