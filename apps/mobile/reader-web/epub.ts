import ePub, { EpubCFI, type Contents } from "@likecoin/epub-ts";

import { attachSwipe, isPageTap } from "@rainbound/core/common/swipe";
import { AUTO_SCROLL_PX_PER_SECOND } from "@rainbound/core/preferences/readerOptions";
import { loadLocations, locationContains, readLocation } from "@rainbound/core/reading/epub/locations";
import { sanitizeEpubDocument } from "@rainbound/core/reading/epub/sanitize";
import { BASE_FONT_SIZE, buildBookTheme, computeEpubFrame, markAlignedParagraphs, MIN_SPREAD_WIDTH } from "@rainbound/core/reading/epub/theme";
import { spreadMode, typographyKey, type EpubBook, type EpubFrame, type EpubLocation, type Rendition } from "@rainbound/core/reading/epub/types";
import type { ReaderProgress } from "@rainbound/core/reading/readerData";
import { buildTocEntries, getEpubPosition, isValidEpubLocator, pageTapZone, type TocEntry } from "@rainbound/core/reading/readerRules";

import type { HostMessage, WebDisplay } from "../lib/reader/webBridge";

import { loadBookFile, onHostMessage, post, reportActivity } from "./shared";

/*
 * EPUB na WebView do app, com o mesmo epub-ts e as mesmas peças do site
 * (core/reading/epub: tema, moldura, posições, limpeza do conteúdo; sumário
 * e capítulo em core/reading/readerRules): o CFI e as posições batem com as
 * do site, e o progresso passa de um para o outro. O que aqui é próprio é
 * só a coreografia que no site fica nos hooks (useEpubRendition,
 * useEpubAppearance): desenhar, repaginar mantendo o trecho, toques e a
 * rolagem automática.
 */

const viewer = document.getElementById("viewer")!;
const SETTLE_MS = 100;

let book: EpubBook | null = null;
let tocEntries: TocEntry[] = [];
let rendition: Rendition | null = null;
let display: WebDisplay | null = null;
let applied: { zoom: number; frame: EpubFrame; typography: string; flow: string } | null = null;
/* Âncora: ao repaginar, volta para ela. */
let lastCfi: string | null = null;
/* Mudanças de tamanho em andamento: as posições do epub-ts são de telas intermediárias e ficam ignoradas. */
let relayout = 0;
let progressEnabled = false;
let restoredProgress: ReaderProgress | null = null;
const epubCfi = new EpubCFI();

function frameFor(current: WebDisplay) {
  return computeEpubFrame(document.documentElement.clientWidth, current.zoom, current.epub);
}

function setVisible(visible: boolean) {
  viewer.style.transition = visible ? "opacity 250ms cubic-bezier(0.2, 0.8, 0.2, 1)" : "none";
  viewer.style.opacity = visible ? "1" : "0";
}

function paintPage(current: WebDisplay) {
  document.documentElement.style.background = current.colors.background;
  document.body.style.background = current.colors.background;
}

function turn(forward: boolean) {
  reportActivity();
  if (forward) void rendition?.next();
  else void rendition?.prev();
}

/* Toque no texto: as bordas viram (no modo Páginas), o meio mostra ou esconde os controles. */
function handleTap(event: MouseEvent, frame: Element | null) {
  if (!isPageTap(event.target) || !display) return;

  const left = frame?.getBoundingClientRect().left ?? 0;
  const x = event.clientX + left;
  const zone = display.epub.epubFlow === "paginated" ? pageTapZone(x, document.documentElement.clientWidth, "ltr") : "tap";

  if (zone === "tap") post({ type: "tap" });
  else turn(zone === "next");
}

/// Rolagem automática (modo Rolagem)

let autoFrame = 0;

function stopAutoScroll(notify: boolean) {
  if (!autoFrame) return;

  cancelAnimationFrame(autoFrame);
  autoFrame = 0;
  if (notify) post({ type: "autoScrollStop" });
}

function startAutoScroll() {
  const scroller = rendition?.manager?.container as HTMLElement | undefined;

  if (!scroller || !display || autoFrame) return;

  const speed = AUTO_SCROLL_PX_PER_SECOND[display.strip.autoScrollSpeed];
  let last = performance.now();
  let position = scroller.scrollTop;

  const tick = (now: number) => {
    position += (speed * (now - last)) / 1000;
    last = now;
    scroller.scrollTo({ top: position });
    reportActivity();

    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
      autoFrame = 0;
      post({ type: "autoScrollStop" });
      return;
    }

    autoFrame = requestAnimationFrame(tick);
  };

  autoFrame = requestAnimationFrame(tick);
}

function syncAutoScroll() {
  if (display?.autoScroll && display.epub.epubFlow === "scrolled") startAutoScroll();
  else stopAutoScroll(false);
}
///

/* Desenha o livro (refeito ao trocar entre Páginas e Rolagem: gerenciadores diferentes). */
async function render(locator: string | null) {
  if (!book || !display) return;

  stopAutoScroll(false);
  rendition?.destroy();
  if (book.rendition === rendition) (book as { rendition?: unknown }).rendition = undefined;

  const current = display;
  const scrolled = current.epub.epubFlow === "scrolled";
  const frame = frameFor(current);
  const loadedBook = book;

  progressEnabled = false;
  restoredProgress = null;
  setVisible(false);
  viewer.style.width = `${frame.width}px`;

  const next = loadedBook.renderTo(viewer, {
    width: "100%",
    height: "100%",
    spread: spreadMode(current.epub),
    minSpreadWidth: MIN_SPREAD_WIDTH,
    flow: scrolled ? "scrolled" : "paginated",
    manager: scrolled ? "continuous" : "default",
    gap: frame.gap,
    /* Os listeners de toque dentro do livro precisam disto no WebKit; o conteúdo que executa código sai antes (sanitize). */
    allowScriptedContent: true,
  });

  rendition = next;
  next.themes.default(buildBookTheme(current.colors, current.theme, current.epub));
  next.themes.fontSize(`${BASE_FONT_SIZE * current.zoom}px`);
  applied = { zoom: current.zoom, frame, typography: typographyKey(current.epub), flow: current.epub.epubFlow };

  next.hooks.content.register((contents: Contents) => {
    const doc = contents.document;
    const frameElement = doc.defaultView?.frameElement ?? null;

    markAlignedParagraphs(doc);
    doc.addEventListener("click", (event) => handleTap(event, frameElement));
    doc.addEventListener("touchstart", () => {
      reportActivity();
      stopAutoScroll(true);
    }, { passive: true });

    if (!scrolled) attachSwipe(doc, () => ({ onPrevious: () => turn(false), onNext: () => turn(true) }));
  });

  next.on("relocated", (location: EpubLocation) => {
    if (relayout > 0 || next !== rendition) return;

    const position = readLocation(loadedBook, next, tocEntries, epubCfi, location);

    if (!position) return;

    if (!lastCfi || !locationContains(epubCfi, location, lastCfi)) lastCfi = position.progress.locator;

    post({ type: "page", info: position.pageInfo });

    /* Na restauração o epub-ts pode passar pelo começo do livro: só a posição final vale. */
    if (progressEnabled) post({ type: "progress", progress: position.progress });
    else restoredProgress = position.progress;
  });

  const target = lastCfi ?? locator;

  try {
    if (target && isValidEpubLocator(target) && getEpubPosition(loadedBook, target) !== null) {
      try {
        await next.display(target);
      } catch (error) {
        post({ type: "log", message: `Não deu para voltar à posição salva: ${String(error)}` });
        await next.display();
      }
    } else {
      await next.display();
    }

    if (next !== rendition) return;

    progressEnabled = true;
    if (restoredProgress) post({ type: "progress", progress: restoredProgress });

    const scroller = scrolled ? (next.manager?.container as HTMLElement | undefined) : undefined;

    scroller?.addEventListener("scroll", reportActivity, { passive: true });
    setVisible(true);
    syncAutoScroll();
  } catch (error) {
    post({ type: "error", message: "O arquivo pode estar corrompido ou fora do padrão EPUB." });
    post({ type: "log", message: String(error) });
  }
}

/* Tema, texto e margens: cores só trocam o CSS; o resto repagina e volta à âncora. */
async function apply(sizeChanged: boolean) {
  if (!rendition || !applied || !display) return;

  const current = display;

  if (current.epub.epubFlow !== applied.flow) {
    await render(lastCfi);
    return;
  }

  const typography = typographyKey(current.epub);
  const frame = frameFor(current);
  const changed = frame.width !== applied.frame.width || frame.gap !== applied.frame.gap || current.zoom !== applied.zoom || typography !== applied.typography;

  paintPage(current);
  rendition.themes.default(buildBookTheme(current.colors, current.theme, current.epub));
  if (current.zoom !== applied.zoom) rendition.themes.fontSize(`${BASE_FONT_SIZE * current.zoom}px`);
  applied = { ...applied, zoom: current.zoom, frame, typography };
  syncAutoScroll();

  if (!changed && !sizeChanged) return;

  relayout += 1;

  try {
    setVisible(false);
    viewer.style.width = `${frame.width}px`;
    rendition.manager.settings.gap = frame.gap;
    rendition.spread(spreadMode(current.epub), MIN_SPREAD_WIDTH);
    rendition.resize();
    rendition.manager.updateLayout();
    rendition.clear();
    await rendition.display(lastCfi ?? undefined);
    await rendition.reportLocation();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  } catch (error) {
    post({ type: "log", message: `Não deu para voltar ao trecho: ${String(error)}` });
  } finally {
    relayout -= 1;
    setVisible(true);
    void rendition.reportLocation();
  }
}

/* Celular virado ou iPad em tela dividida: repagina quando a área assenta. */
let resizeTimer = 0;

window.addEventListener("resize", () => {
  if (!rendition) return;

  setVisible(false);
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => void apply(true), SETTLE_MS);
});

async function open(message: Extract<HostMessage, { type: "init" }>) {
  display = message.display;
  paintPage(display);

  let data: ArrayBuffer;

  try {
    data = await loadBookFile(message.fileUrl);
  } catch {
    post({ type: "error", message: "Não foi possível ler o arquivo baixado." });
    return;
  }

  try {
    const opened = ePub();

    await opened.open(data);
    await opened.ready;

    /* Limpa cada seção antes de ela virar HTML do iframe: um script do livro poderia falar com o app. */
    opened.spine.hooks.content.register((doc: Document) => sanitizeEpubDocument(doc));

    await loadLocations(opened, message.locationsKey, {
      read: (key) => (key === message.locationsKey ? message.locations : null),
      write: (key, value) => post({ type: "locations", key, value }),
    });

    book = opened;
    tocEntries = buildTocEntries(opened);
    post({ type: "contents", chapters: tocEntries.map(({ title, href, level }) => ({ title, href, level })) });
    post({ type: "ready" });
    await render(message.locator);
  } catch (error) {
    post({ type: "error", message: "O arquivo pode estar corrompido ou fora do padrão EPUB." });
    post({ type: "log", message: String(error) });
  }
}

onHostMessage((message) => {
  switch (message.type) {
    case "init":
      void open(message);
      break;
    case "display":
      display = message.display;
      void apply(false);
      break;
    case "next":
      turn(true);
      break;
    case "previous":
      turn(false);
      break;
    case "goToChapter":
      void rendition?.display(message.href);
      break;
    case "goToLocator":
      if (isValidEpubLocator(message.locator)) void rendition?.display(message.locator);
      break;
    default:
      break;
  }
});
