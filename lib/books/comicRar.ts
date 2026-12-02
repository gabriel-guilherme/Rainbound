/*
 * CBR (RAR de imagens) → CBZ, no navegador, antes do envio. O RAR é
 * aberto pelo libarchive.js (libarchive em WebAssembly, licença MIT),
 * carregado só aqui; as páginas seguem a mesma compressão do CBZ
 * (comicCompression.ts). O servidor e o leitor só veem o CBZ.
 *
 * Desligado por enquanto: só é usado com CBR_UPLOAD_ENABLED (files.ts).
 *
 * O worker e o .wasm do libarchive.js não entram no bundle: ficam em
 * public/vendor/libarchive/ (copiados de node_modules/libarchive.js/dist;
 * ao atualizar o pacote, copiar de novo os dois arquivos).
 */
import { Archive } from "libarchive.js";

import { comicFromEntries, compressComic, type CompressionProgress } from "./comicCompression";
import { BOOK_FILE_TYPES } from "./files";

const WORKER_URL = "/vendor/libarchive/worker-bundle.js";

export class ComicRarError extends Error {}

let initialized = false;

/* Muitos "CBR" são ZIP com a extensão trocada: os 4 primeiros bytes dizem. */
async function isZip(file: File) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());

  return head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04;
}

function cbzName(fileName: string) {
  return fileName.replace(/\.cbr$/i, "") + ".cbz";
}

/* Abre o RAR e devolve cada arquivo dele (caminho → bytes). */
async function readRarEntries(file: File, onExtracted?: (count: number) => void) {
  if (!initialized) {
    Archive.init({ workerUrl: WORKER_URL });
    initialized = true;
  }

  const archive = await Archive.open(file);

  try {
    if (await archive.hasEncryptedData()) {
      throw new ComicRarError("Este CBR tem senha. Tire a senha ou envie como CBZ.");
    }

    const pending: Promise<[string, Uint8Array]>[] = [];

    await archive.extractFiles((entry: { file: File; path: string }) => {
      pending.push(
        entry.file.arrayBuffer().then((buffer) => [`${entry.path}${entry.file.name}`, new Uint8Array(buffer)]),
      );
      onExtracted?.(pending.length);
    });

    return Object.fromEntries(await Promise.all(pending));
  } finally {
    /* Encerra o worker e devolve a memória do WebAssembly. */
    await archive.close();
  }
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
