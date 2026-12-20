import { GlobalWorkerOptions, getDocument, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist";

import { attachSwipe } from "@rainbound/core/common/swipe";
import { AUTO_SCROLL_PX_PER_SECOND, STRIP_GAP_PX } from "@rainbound/core/preferences/readerOptions";
import {
  getPdfPage,
  nextSpreadPage,
  pagedPosition,
  pageTapZone,
  PDF_LOCATOR_PREFIX,
  previousSpreadPage,
  SCROLL_READING_LINE,
  SCROLL_STEP,
  scrolledPosition,
  SPREAD_MIN_WIDTH,
  spreadEnd,
  spreadStart,
} from "@rainbound/core/reading/readerRules";

import type { HostMessage, WebDisplay } from "../lib/reader/webBridge";

import { loadBookFile, onHostMessage, post, reportActivity } from "./shared";

/*
 * PDF na WebView do app, com o pdf.js (o mesmo motor do site): Páginas (uma
 * ou duas lado a lado, no ajuste escolhido, com o zoom das configurações) ou
 * Rolagem (páginas uma embaixo da outra, desenhadas só perto da tela). A
 * pinça amplia na hora (o zoom da própria WebView) e as páginas são
 * redesenhadas na nova escala, para o texto não borrar. Mesmo locator do site
 * (`pdf-page:N`). Pode trocar por um motor nativo no futuro sem mudar o leitor.
 */

declare const __PDF_WORKER__: string;

GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(new Blob([__PDF_WORKER__], { type: "text/javascript" })));

const viewer = document.getElementById("viewer")!;
/* Respiro em volta das páginas. */
const PADDING = 12;
/* Proporção (largura / altura) de uma folha A4, até a do arquivo chegar. */
const DEFAULT_ASPECT = 210 / 297;
/* Largura da tira na Rolagem com zoom 100% (a mesma do site). */
const STRIP_WIDTH = 720;
/* Na Rolagem, páginas desenhadas antes e depois das que estão na tela. */
const RENDER_AROUND = 2;

let pdf: PDFDocumentProxy | null = null;
let display: WebDisplay | null = null;
let aspect = DEFAULT_ASPECT;
let pageNumber = 1;
let mode: "paginated" | "scrolled" | null = null;
const tasks = new Map<HTMLCanvasElement, RenderTask>();

function pinchScale() {
  return Math.min(Math.max(window.visualViewport?.scale ?? 1, 1), 4);
}

function isPinched() {
  return pinchScale() > 1.01;
}

function areaSize() {
  return { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight };
}

/* Desenha uma página num canvas, na largura de tela pedida (cancela o desenho anterior do mesmo canvas). */
async function paint(canvas: HTMLCanvasElement, page: number, cssWidth: number) {
  if (!pdf) return;

  tasks.get(canvas)?.cancel();

  const pdfPage = await pdf.getPage(page);
  const base = pdfPage.getViewport({ scale: 1 });
  const cssScale = cssWidth / base.width;
  const pixelRatio = Math.min((window.devicePixelRatio || 1) * pinchScale(), 4);
  const viewport = pdfPage.getViewport({ scale: cssScale * pixelRatio });

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.style.width = `${Math.floor(cssWidth)}px`;
  canvas.style.height = `${Math.floor(base.height * cssScale)}px`;

  const task = pdfPage.render({ canvasContext: canvas.getContext("2d")!, viewport });

  tasks.set(canvas, task);

  try {
    await task.promise;
  } catch {
    /* Cancelado por um desenho mais novo. */
  } finally {
    if (tasks.get(canvas) === task) tasks.delete(canvas);
  }
}

function pageCanvas() {
  const canvas = document.createElement("canvas");

  canvas.className = "page";
  if (display?.theme === "sepia") canvas.style.filter = "sepia(0.45) brightness(0.97)";

  return canvas;
}

function paintBackground() {
  if (!display) return;

  document.documentElement.style.background = display.colors.background;
  document.body.style.background = display.colors.background;
}

/// Páginas

function twoPages() {
  const { width, height } = areaSize();

  return display?.pages.spread === "auto" && width >= SPREAD_MIN_WIDTH && width > height && (pdf?.numPages ?? 0) > 1;
}

function renderPaginated() {
  if (!pdf || !display) return;

  const total = pdf.numPages;
  const two = twoPages();
  const start = spreadStart(Math.min(Math.max(pageNumber, 1), total), two);
  const end = spreadEnd(start, two, total);
  const shown = end > start ? [start, end] : [start];
  const ordered = display.direction === "rtl" ? [...shown].reverse() : shown;
  const { width, height } = areaSize();
  const availableWidth = (width - PADDING * 2) / ordered.length;
  const availableHeight = height - PADDING * 2;
  const fit = display.pages.fit;
  const fitted = fit === "width" ? availableWidth : fit === "height" ? availableHeight * aspect : Math.min(availableWidth, availableHeight * aspect);
  const pageWidth = Math.max(Math.floor(fitted * display.zoom), 120);

  viewer.className = "paged";
  viewer.style.gap = "";
  viewer.replaceChildren();

  const row = document.createElement("div");

  row.className = "spread";
  viewer.append(row);

  for (const page of ordered) {
    const canvas = pageCanvas();

    row.append(canvas);
    void paint(canvas, page, pageWidth);
  }

  viewer.scrollTo({ top: 0, left: 0 });

  const position = pagedPosition(start, end, total, PDF_LOCATOR_PREFIX);

  post({ type: "page", info: position.pageInfo });
  post({ type: "progress", progress: position.progress });
}

function turnPaginated(forward: boolean) {
  if (!pdf) return;

  reportActivity();
  pageNumber = forward ? nextSpreadPage(pageNumber, twoPages(), pdf.numPages) : previousSpreadPage(pageNumber, twoPages());
  renderPaginated();
}
///

/// Rolagem

let slots: { holder: HTMLDivElement; canvas: HTMLCanvasElement | null }[] = [];
let scrollFrame = 0;
let lastReported = "";

/* Largura das páginas na Rolagem: a tira (ou a tela toda), com o zoom; maior que a tela, rola para o lado. */
function stripWidth() {
  const available = areaSize().width - PADDING * 2;
  const base = display?.strip.stripWidth === "full" ? available : Math.min(available, STRIP_WIDTH);

  return Math.max(Math.floor(base * (display?.zoom ?? 1)), 120);
}

function renderScrolled(startPage: number) {
  if (!pdf || !display) return;

  const width = stripWidth();

  viewer.className = "scrolled";
  viewer.style.gap = `${STRIP_GAP_PX[display.strip.stripGap]}px`;
  viewer.replaceChildren();
  slots = [];

  for (let page = 1; page <= pdf.numPages; page += 1) {
    const holder = document.createElement("div");

    holder.className = "slot";
    holder.style.width = `${width}px`;
    holder.style.height = `${Math.floor(width / aspect)}px`;
    viewer.append(holder);
    slots.push({ holder, canvas: null });
  }

  const target = slots[Math.min(Math.max(startPage, 1), slots.length) - 1];

  viewer.scrollTop = target ? target.holder.offsetTop - PADDING : 0;
  measureScrolled();
}

/* Página atual (a que passa pela linha de leitura), e só as perto da tela ficam desenhadas. */
function measureScrolled() {
  if (!pdf || slots.length === 0) return;

  const line = viewer.scrollTop + viewer.clientHeight * SCROLL_READING_LINE;
  let page = 1;

  for (let index = 0; index < slots.length && slots[index].holder.offsetTop <= line; index += 1) page = index + 1;

  slots.forEach((slot, index) => {
    const near = Math.abs(index + 1 - page) <= RENDER_AROUND;

    if (near && !slot.canvas) {
      slot.canvas = pageCanvas();
      slot.holder.append(slot.canvas);
      void paint(slot.canvas, index + 1, stripWidth()).then(() => {
        /* A página tem outra proporção: a vaga fica do tamanho dela. */
        if (slot.canvas) slot.holder.style.height = slot.canvas.style.height;
      });
    } else if (!near && slot.canvas) {
      tasks.get(slot.canvas)?.cancel();
      slot.canvas.remove();
      slot.canvas = null;
    }
  });

  pageNumber = page;

  const atTop = viewer.scrollTop <= 4;
  const atBottom = viewer.scrollTop + viewer.clientHeight >= viewer.scrollHeight - 4;
  const key = `${page}|${atTop}|${atBottom}`;

  if (key === lastReported) return;

  lastReported = key;

  const position = scrolledPosition(page, pdf.numPages, atTop, atBottom, PDF_LOCATOR_PREFIX);

  post({ type: "page", info: position.pageInfo });
  post({ type: "progress", progress: position.progress });
}

viewer.addEventListener(
  "scroll",
  () => {
    if (mode !== "scrolled") return;

    reportActivity();
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(measureScrolled);
  },
  { passive: true },
);

let autoFrame = 0;

function stopAutoScroll(notify: boolean) {
  if (!autoFrame) return;

  cancelAnimationFrame(autoFrame);
  autoFrame = 0;
  if (notify) post({ type: "autoScrollStop" });
}

function syncAutoScroll() {
  if (!display?.autoScroll || mode !== "scrolled") {
    stopAutoScroll(false);
    return;
  }

  if (autoFrame) return;

  const speed = AUTO_SCROLL_PX_PER_SECOND[display.strip.autoScrollSpeed];
  let last = performance.now();
  let position = viewer.scrollTop;

  const tick = (now: number) => {
    position += (speed * (now - last)) / 1000;
    last = now;
    viewer.scrollTop = position;

    if (viewer.scrollTop + viewer.clientHeight >= viewer.scrollHeight - 1) {
      autoFrame = 0;
      post({ type: "autoScrollStop" });
      return;
    }

    autoFrame = requestAnimationFrame(tick);
  };

  autoFrame = requestAnimationFrame(tick);
}
///

function render() {
  if (!display) return;

  paintBackground();
  stopAutoScroll(false);
  lastReported = "";
  mode = display.pages.flow === "scrolled" ? "scrolled" : "paginated";

  if (mode === "scrolled") renderScrolled(pageNumber);
  else renderPaginated();

  syncAutoScroll();
}

/* Toque: nas Páginas, as bordas viram; o meio (e qualquer toque na Rolagem) mostra ou esconde os controles. */
viewer.addEventListener("click", (event) => {
  if (!display) return;

  const zone = mode === "paginated" && !isPinched() ? pageTapZone(event.clientX, areaSize().width, display.direction) : "tap";

  if (zone === "tap") post({ type: "tap" });
  else turnPaginated(zone === "next");
});

document.addEventListener(
  "touchstart",
  () => {
    reportActivity();
    stopAutoScroll(true);
  },
  { passive: true },
);

attachSwipe(document, () => (mode === "paginated" && !isPinched() ? { onPrevious: () => turnPaginated(display?.direction === "rtl"), onNext: () => turnPaginated(display?.direction !== "rtl") } : null), { scrollRoot: viewer });

/* Pinça ou giro da tela: redesenha na escala nova quando assenta. */
let resizeTimer = 0;

function scheduleRedraw() {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (mode === "paginated") renderPaginated();
    else if (mode === "scrolled") renderScrolled(pageNumber);
  }, 150);
}

window.visualViewport?.addEventListener("resize", scheduleRedraw);
window.addEventListener("resize", scheduleRedraw);

async function open(message: Extract<HostMessage, { type: "init" }>) {
  display = message.display;
  pageNumber = getPdfPage(message.locator);
  paintBackground();

  let data: ArrayBuffer;

  try {
    data = await loadBookFile(message.fileUrl);
  } catch {
    post({ type: "error", message: "Não foi possível ler o arquivo baixado." });
    return;
  }

  try {
    pdf = await getDocument({ data: new Uint8Array(data) }).promise;

    const first = await pdf.getPage(1);
    const viewport = first.getViewport({ scale: 1 });

    aspect = viewport.width / viewport.height || DEFAULT_ASPECT;
    pageNumber = Math.min(Math.max(pageNumber, 1), pdf.numPages);
    post({ type: "ready" });
    render();
  } catch (error) {
    post({ type: "error", message: "O arquivo pode estar corrompido ou não é um PDF." });
    post({ type: "log", message: String(error) });
  }
}

onHostMessage((message) => {
  switch (message.type) {
    case "init":
      void open(message);
      break;
    case "display": {
      const flowChanged = display?.pages.flow !== message.display.pages.flow;
      const redraw = flowChanged || display?.zoom !== message.display.zoom || display?.theme !== message.display.theme || display?.pages.fit !== message.display.pages.fit || display?.pages.spread !== message.display.pages.spread || display?.direction !== message.display.direction || display?.strip.stripWidth !== message.display.strip.stripWidth || display?.strip.stripGap !== message.display.strip.stripGap;

      display = message.display;
      paintBackground();

      if (redraw) render();
      else syncAutoScroll();
      break;
    }
    case "next":
      if (mode === "scrolled") viewer.scrollBy({ top: viewer.clientHeight * SCROLL_STEP, behavior: "smooth" });
      else turnPaginated(true);
      break;
    case "previous":
      if (mode === "scrolled") viewer.scrollBy({ top: -viewer.clientHeight * SCROLL_STEP, behavior: "smooth" });
      else turnPaginated(false);
      break;
    case "goToPage":
    case "goToLocator": {
      if (!pdf) break;

      pageNumber = Math.min(Math.max(message.type === "goToPage" ? message.page : getPdfPage(message.locator), 1), pdf.numPages);

      if (mode === "scrolled") renderScrolled(pageNumber);
      else renderPaginated();
      break;
    }
    default:
      break;
  }
});
