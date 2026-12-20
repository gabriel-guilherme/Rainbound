import { File, type Directory } from "expo-file-system";
import { inflateSync } from "fflate";

import { getImageType, isComicPage, sortComicPages } from "@rainbound/core/books/comicFiles";

/*
 * CBZ (zip de imagens) lido aos pedaços: o índice do zip (central directory,
 * no fim do arquivo) diz onde cada página está, e cada página só sai do zip
 * quando o leitor pede, gravada como imagem na pasta de trabalho do livro
 * (e reaproveitada da próxima vez). Assim um CBZ de 200 MB nunca fica
 * inteiro na memória do celular. Aceita páginas guardadas sem compressão e
 * com deflate, e zip64 (arquivos e índices grandes).
 */

type Entry = { name: string; method: number; compressedSize: number; localOffset: number };

export type ComicArchive = {
  pageCount: number;
  /* Endereço (file://) da imagem da página (0-based), tirada do zip na primeira vez. */
  pageUri: (index: number) => Promise<string>;
  close: () => void;
};

export class ComicArchiveError extends Error {
  constructor(readonly kind: "file" | "empty") {
    super(kind === "empty" ? "Nenhuma imagem encontrada no arquivo." : "O arquivo pode estar corrompido ou fora do padrão CBZ.");
  }
}

const EOCD_SIGNATURE = 0x06054b50;
const ZIP64_LOCATOR_SIGNATURE = 0x07064b50;
const ZIP64_EOCD_SIGNATURE = 0x06064b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
/* Fim do arquivo lido para achar o índice: o registro final (22 bytes) mais o maior comentário possível. */
const TAIL_SIZE = 22 + 0xffff;
const UNSET32 = 0xffffffff;

function u16(bytes: Uint8Array, at: number) {
  return bytes[at] | (bytes[at + 1] << 8);
}

function u32(bytes: Uint8Array, at: number) {
  return (bytes[at] | (bytes[at + 1] << 8) | (bytes[at + 2] << 16) | (bytes[at + 3] << 24)) >>> 0;
}

/* Inteiro de 64 bits como número (até 2^53, muito acima de qualquer livro). */
function u64(bytes: Uint8Array, at: number) {
  return u32(bytes, at) + u32(bytes, at + 4) * 2 ** 32;
}

/* Nomes do zip: UTF-8 (com a marca do zip) ou o padrão antigo, lido byte a byte (só serve para ordenar). */
function decodeName(bytes: Uint8Array, utf8: boolean) {
  if (!utf8) return String.fromCharCode(...bytes);

  let text = "";

  for (let index = 0; index < bytes.length; ) {
    const byte = bytes[index];
    const length = byte < 0x80 ? 1 : byte >= 0xf0 ? 4 : byte >= 0xe0 ? 3 : byte >= 0xc0 ? 2 : 1;
    let code = length === 1 ? byte : byte & (0xff >> (length + 1));

    for (let next = 1; next < length; next += 1) code = (code << 6) | (bytes[index + next] & 0x3f);

    text += String.fromCodePoint(code);
    index += length;
  }

  return text;
}

/* Leituras em fila: o FileHandle tem uma posição só, e dois pedidos ao mesmo tempo se atrapalhariam. */
function serialReader(file: File) {
  const handle = file.open();
  let queue: Promise<unknown> = Promise.resolve();

  const read = (offset: number, length: number) => {
    const next = queue.then(async () => {
      handle.offset = offset;
      return handle.readBytes(length);
    });

    queue = next.catch(() => undefined);

    return next;
  };

  return { read, size: handle.size ?? file.size, close: () => handle.close() };
}

async function readEntries(reader: ReturnType<typeof serialReader>): Promise<Entry[]> {
  const tailStart = Math.max(0, reader.size - TAIL_SIZE);
  const tail = await reader.read(tailStart, reader.size - tailStart);
  let eocd = -1;

  for (let at = tail.length - 22; at >= 0; at -= 1) {
    if (u32(tail, at) === EOCD_SIGNATURE) {
      eocd = at;
      break;
    }
  }

  if (eocd < 0) throw new ComicArchiveError("file");

  let count = u16(tail, eocd + 10);
  let directorySize = u32(tail, eocd + 12);
  let directoryOffset = u32(tail, eocd + 16);

  /* Zip64: os números de verdade ficam num registro anterior, apontado pelo localizador. */
  if (directoryOffset === UNSET32 || directorySize === UNSET32 || count === 0xffff) {
    const locatorAt = eocd - 20;

    if (locatorAt < 0 || u32(tail, locatorAt) !== ZIP64_LOCATOR_SIGNATURE) throw new ComicArchiveError("file");

    const record = await reader.read(u64(tail, locatorAt + 8), 56);

    if (u32(record, 0) !== ZIP64_EOCD_SIGNATURE) throw new ComicArchiveError("file");

    count = u64(record, 32);
    directorySize = u64(record, 40);
    directoryOffset = u64(record, 48);
  }

  const directory = await reader.read(directoryOffset, directorySize);
  const entries: Entry[] = [];

  for (let at = 0, index = 0; index < count && at + 46 <= directory.length; index += 1) {
    if (u32(directory, at) !== CENTRAL_SIGNATURE) throw new ComicArchiveError("file");

    const flags = u16(directory, at + 8);
    const method = u16(directory, at + 10);
    let compressedSize = u32(directory, at + 20);
    const uncompressedSize = u32(directory, at + 24);
    const nameLength = u16(directory, at + 28);
    const extraLength = u16(directory, at + 30);
    const commentLength = u16(directory, at + 32);
    let localOffset = u32(directory, at + 42);
    const name = decodeName(directory.subarray(at + 46, at + 46 + nameLength), (flags & 0x800) !== 0);

    /* Campo extra do zip64: só traz os valores que ficaram no máximo, nesta ordem. */
    for (let extra = at + 46 + nameLength, end = extra + extraLength; extra + 4 <= end; ) {
      const id = u16(directory, extra);
      const size = u16(directory, extra + 2);

      if (id === 0x0001) {
        let field = extra + 4;

        if (uncompressedSize === UNSET32) field += 8;
        if (compressedSize === UNSET32) {
          compressedSize = u64(directory, field);
          field += 8;
        }
        if (localOffset === UNSET32) localOffset = u64(directory, field);
      }

      extra += 4 + size;
    }

    entries.push({ name, method, compressedSize, localOffset });
    at += 46 + nameLength + extraLength + commentLength;
  }

  return entries;
}

async function readEntryData(reader: ReturnType<typeof serialReader>, entry: Entry) {
  const header = await reader.read(entry.localOffset, 30);

  if (u32(header, 0) !== LOCAL_SIGNATURE) throw new ComicArchiveError("file");

  const dataStart = entry.localOffset + 30 + u16(header, 26) + u16(header, 28);
  const data = await reader.read(dataStart, entry.compressedSize);

  if (entry.method === 0) return data;
  if (entry.method === 8) return inflateSync(data);

  throw new ComicArchiveError("file");
}

function extension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "img";
}

/* Abre o CBZ (só o índice) e devolve as páginas em ordem natural de nome. */
export async function openComicArchive(file: File, workDirectory: Directory): Promise<ComicArchive> {
  const reader = serialReader(file);

  try {
    const entries = (await readEntries(reader)).filter((entry) => isComicPage(entry.name) && getImageType(entry.name));
    const byName = new Map(entries.map((entry) => [entry.name, entry]));
    const pages = sortComicPages([...byName.keys()]).map((name) => byName.get(name)!);

    if (pages.length === 0) throw new ComicArchiveError("empty");

    const pending = new Map<number, Promise<string>>();

    const pageUri = (index: number) => {
      const existing = pending.get(index);

      if (existing) return existing;

      const task = (async () => {
        const entry = pages[index];
        const image = new File(workDirectory, `${index + 1}.${extension(entry.name)}`);

        if (image.exists && image.size > 0) return image.uri;

        const bytes = await readEntryData(reader, entry);

        await image.write(bytes);

        return image.uri;
      })();

      /* Falhou: a próxima tentativa lê de novo. */
      task.catch(() => pending.delete(index));
      pending.set(index, task);

      return task;
    };

    return { pageCount: pages.length, pageUri, close: reader.close };
  } catch (error) {
    reader.close();
    throw error instanceof ComicArchiveError ? error : new ComicArchiveError("file");
  }
}
