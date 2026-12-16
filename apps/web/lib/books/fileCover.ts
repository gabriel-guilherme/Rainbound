/*
 * Capa tirada do próprio arquivo do livro, no navegador, ao escolher o
 * arquivo no cadastro: PDF usa a primeira página; EPUB, a capa declarada
 * no OPF; CBZ, a primeira página (mesma ordem do leitor). CBR passa por
 * aqui já convertido em CBZ, no envio (clientUpload). Sai sempre em 7:10
 * (a moldura das capas no site) com até 1200 px de altura, sem cortar:
 * o que sobra vira um fundo desfocado da própria imagem. Qualquer falha
 * vira `null` (livro sem capa).
 */
import { getSelectableFileExtension } from "@rainbound/core/books/files";
import { isComicPage, sortComicPages, unzipAsync } from "@rainbound/core/books/comicFiles";

const COVER_MAX_HEIGHT = 1200;
const COVER_RATIO = 7 / 10;
const COVER_QUALITY = 0.85;

const RATIO_TOLERANCE = 0.02;

export async function extractFileCover(file: File): Promise<File | null> {
  try {
    switch (getSelectableFileExtension(file.name)) {
      case "pdf":
        return await pdfCover(file);
      case "epub":
        return await epubCover(file);
      case "cbz":
        return await comicCover(file);
      default:
        return null;
    }
  } catch {
    return null;
  }
}

/* Devolve a tela como WEBP (ou o que o navegador gerar). */
async function canvasToFile(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", COVER_QUALITY),
  );

  if (!blob) return null;

  const extension = blob.type.split("/")[1] ?? "png";

  return new File([blob], `capa.${extension}`, { type: blob.type });
}

/* Retângulo da imagem escalada para cobrir (`cover`) ou caber (`contain`) na tela. */
function fitRect(width: number, height: number, canvas: HTMLCanvasElement, mode: "cover" | "contain") {
  const pick = mode === "cover" ? Math.max : Math.min;
  const scale = pick(canvas.width / width, canvas.height / height);
  const w = width * scale;
  const h = height * scale;

  return [(canvas.width - w) / 2, (canvas.height - h) / 2, w, h] as const;
}

/*
 * Põe a imagem numa tela 7:10 inteira, sem cortar. Proporção diferente:
 * embaixo, a mesma imagem cobrindo tudo, desfocada e escurecida; em cima,
 * ela inteira. Sem `filter` no canvas (navegadores antigos), o fundo só
 * escurece.
 */
async function fitCover(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");

  canvas.height = Math.round(Math.min(COVER_MAX_HEIGHT, Math.max(height, width / COVER_RATIO)));
  canvas.width = Math.round(canvas.height * COVER_RATIO);

  const context = canvas.getContext("2d");
  if (!context) return null;

  if (Math.abs(width / height - COVER_RATIO) <= RATIO_TOLERANCE) {
    context.drawImage(source, ...fitRect(width, height, canvas, "cover"));
    return canvasToFile(canvas);
  }

  context.filter = `blur(${Math.round(canvas.width / 25)}px)`;
  context.drawImage(source, ...fitRect(width, height, canvas, "cover"));
  context.filter = "none";
  context.fillStyle = "rgb(0 0 0 / 0.35)";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.drawImage(source, ...fitRect(width, height, canvas, "contain"));

  return canvasToFile(canvas);
}

async function imageToFile(data: Uint8Array) {
  const bitmap = await createImageBitmap(new Blob([data as BlobPart]));

  try {
    return await fitCover(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

/* ---------- PDF ---------- */

async function pdfCover(file: File) {
  const { pdfjs } = await import("react-pdf");

  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;

  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: COVER_MAX_HEIGHT / Math.max(base.width, base.height) });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);

    const context = canvas.getContext("2d");
    if (!context) return null;

    /* Página com fundo transparente ficaria preta no WEBP. */
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: context, viewport }).promise;

    return await fitCover(canvas, canvas.width, canvas.height);
  } finally {
    await pdf.destroy();
  }
}

/* ---------- CBZ ---------- */

/* Lista os nomes sem descompactar nada (o filtro recusa tudo). */
async function zipNames(data: Uint8Array) {
  const names: string[] = [];

  await unzipAsync(data, (entry) => {
    names.push(entry.name);
    return false;
  });

  return names;
}

async function readEntry(data: Uint8Array, name: string) {
  const files = await unzipAsync(data, (entry) => entry.name === name);

  return files[name] ?? null;
}

async function comicCover(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());
  const [first] = sortComicPages((await zipNames(data)).filter(isComicPage));

  if (!first) return null;

  const image = await readEntry(data, first);

  return image ? imageToFile(image) : null;
}

/* ---------- EPUB ---------- */

function parseXml(bytes: Uint8Array) {
  return new DOMParser().parseFromString(new TextDecoder().decode(bytes), "application/xml");
}

/* Pelo nome local: o OPF às vezes vem com prefixo (`opf:item`). */
function elements(doc: Document, localName: string) {
  return Array.from(doc.getElementsByTagNameNS("*", localName));
}

/* Caminho no ZIP de um href relativo ao OPF. */
function resolveHref(opfPath: string, href: string) {
  const url = new URL(href, `https://epub.local/${opfPath}`);

  return decodeURIComponent(url.pathname.slice(1));
}

/*
 * Capa declarada no OPF: EPUB 3 (`properties="cover-image"`), EPUB 2
 * (`<meta name="cover" content="id">`) ou, por último, uma imagem com
 * "cover" no id ou no caminho. Sem nenhuma, fica sem capa (chutar a
 * primeira imagem costuma pegar um logo ou uma ilustração).
 */
function findCoverHref(opf: Document) {
  const items = elements(opf, "item");
  const images = items.filter((item) => item.getAttribute("media-type")?.startsWith("image/"));

  const byProperty = images.find((item) =>
    (item.getAttribute("properties") ?? "").split(/\s+/).includes("cover-image"),
  );

  if (byProperty) return byProperty.getAttribute("href");

  const coverMeta = elements(opf, "meta").find((meta) => meta.getAttribute("name") === "cover");
  const coverId = coverMeta?.getAttribute("content");

  if (coverId) {
    const byId = images.find((item) => item.getAttribute("id") === coverId);

    if (byId) return byId.getAttribute("href");
    /* Alguns geradores põem o caminho no lugar do id. */
    if (images.some((item) => item.getAttribute("href") === coverId)) return coverId;
  }

  const byName = images.find((item) =>
    /cover/i.test(`${item.getAttribute("id") ?? ""} ${item.getAttribute("href") ?? ""}`),
  );

  return byName?.getAttribute("href") ?? null;
}

async function epubCover(file: File) {
  const data = new Uint8Array(await file.arrayBuffer());

  const container = await readEntry(data, "META-INF/container.xml");
  if (!container) return null;

  const opfPath = elements(parseXml(container), "rootfile")[0]?.getAttribute("full-path");
  if (!opfPath) return null;

  const opfBytes = await readEntry(data, opfPath);
  if (!opfBytes) return null;

  const href = findCoverHref(parseXml(opfBytes));
  if (!href) return null;

  const image = await readEntry(data, resolveHref(opfPath, href));

  return image ? imageToFile(image) : null;
}
