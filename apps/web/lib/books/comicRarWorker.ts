/*
 * Worker que abre o CBR (lib/books/comicRar.ts). O UnRAR em WebAssembly
 * (node-unrar-js) extrai de forma síncrona: aqui ele não trava a aba, e
 * encerrar o worker devolve a memória do WebAssembly.
 *
 * O .wasm não entra no bundle: fica em public/vendor/unrar/ (copiado de
 * node_modules/node-unrar-js/esm/js/unrar.wasm; ao atualizar o pacote,
 * copiar de novo).
 */
import { createExtractorFromData, UnrarError } from "node-unrar-js";

const WASM_URL = "/vendor/unrar/unrar.wasm";

export type RarWorkerRequest = { file: File };

export type RarWorkerMessage =
  | { type: "progress"; count: number }
  | { type: "done"; entries: [string, Uint8Array][] }
  | { type: "error"; reason: "encrypted" | "damaged" | "unreadable"; detail: string; file?: string };

function send(message: RarWorkerMessage, transfer: Transferable[] = []) {
  self.postMessage(message, { transfer });
}

async function extract(file: File) {
  const [wasmBinary, data] = await Promise.all([
    fetch(WASM_URL).then((response) => response.arrayBuffer()),
    file.arrayBuffer(),
  ]);
  const extractor = await createExtractorFromData({ wasmBinary, data });
  const entries: [string, Uint8Array][] = [];

  for (const { fileHeader, extraction } of extractor.extract().files) {
    if (fileHeader.flags.directory || !extraction) continue;

    entries.push([fileHeader.name, extraction]);
    send({ type: "progress", count: entries.length });
  }

  send({ type: "done", entries }, entries.map(([, bytes]) => bytes.buffer));
}

self.onmessage = ({ data }: MessageEvent<RarWorkerRequest>) => {
  extract(data.file).catch((error: unknown) => {
    const detail = error instanceof Error ? error.message : String(error);

    if (!(error instanceof UnrarError)) {
      send({ type: "error", reason: "unreadable", detail });
    } else if (error.reason === "ERAR_MISSING_PASSWORD" || error.reason === "ERAR_BAD_PASSWORD") {
      send({ type: "error", reason: "encrypted", detail });
    } else if (error.reason === "ERAR_BAD_DATA") {
      send({ type: "error", reason: "damaged", detail, file: error.file });
    } else {
      send({ type: "error", reason: "unreadable", detail });
    }
  });
};
