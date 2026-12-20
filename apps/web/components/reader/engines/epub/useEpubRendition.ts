"use client";

import { useEffect, type RefObject } from "react";
import { EpubCFI } from "@likecoin/epub-ts";

import type { EpubFlow } from "@rainbound/core/preferences/rules";
import { attachSwipe } from "@/lib/swipe";

import { isPageTap } from "../../hooks/useImmersiveControls";

import { getEpubPosition, isValidEpubLocator } from "../../readerUtils";
import type { ReaderProgress, TurnDirection } from "../../readerTypes";
import { locationContains, readLocation } from "@rainbound/core/reading/epub/locations";
import {
  BASE_FONT_SIZE,
  MIN_SPREAD_WIDTH,
  buildBookTheme,
  computeEpubFrame,
  markAlignedParagraphs,
} from "@rainbound/core/reading/epub/theme";

import {
  forwardKeyToReader,
  readBookColors,
  spreadMode,
  typographyKey,
  type EpubLocation,
  type EpubRefs,
  type LoadedBook,
} from "./epubUtils";

/*
 * Rendition (a parte do epub-ts que desenha): refeita ao trocar entre
 * Páginas e Rolagem (gerenciadores diferentes), abrindo onde estava ou na
 * posição salva.
 */
export function useEpubRendition(
  loaded: LoadedBook | null,
  flow: EpubFlow,
  initialLocatorRef: RefObject<string | null | undefined>,
  refs: EpubRefs,
) {
  const {
    areaRef,
    viewerRef,
    renditionRef,
    appliedRef,
    lastCfiRef,
    relayoutRef,
    displayRef,
    callbacksRef,
  } = refs;

  useEffect(() => {
    const area = areaRef.current;
    const viewer = viewerRef.current;

    if (!loaded || !area || !viewer) return;

    const { book, tocEntries } = loaded;
    const scrolled = flow === "scrolled";
    const { zoom, theme, epub } = displayRef.current;
    const frame = computeEpubFrame(area.clientWidth, zoom, epub);

    let cancelled = false;
    let progressEnabled = false;
    /* Posição da restauração, entregue ao Reader quando ela termina. */
    let restoredProgress: ReaderProgress | null = null;

    viewer.style.width = `${frame.width}px`;

    const rendition = book.renderTo(viewer, {
      width: "100%",
      height: "100%",
      spread: spreadMode(epub),
      minSpreadWidth: MIN_SPREAD_WIDTH,
      flow: scrolled ? "scrolled" : "paginated",
      manager: scrolled ? "continuous" : "default",
      gap: frame.gap,
      /*
       * Necessário no WebKit (iPhone): sem allow-scripts no sandbox,
       * os listeners de toque e teclado no livro não disparam. O
       * conteúdo que executa código é removido antes (epubSanitize).
       */
      allowScriptedContent: true,
    });

    rendition.themes.default(buildBookTheme(readBookColors(viewer), theme, epub));
    rendition.themes.fontSize(`${BASE_FONT_SIZE * zoom}px`);
    renditionRef.current = rendition;
    appliedRef.current = { zoom, frame, typography: typographyKey(epub) };

    const epubCfi = new EpubCFI();

    /*
     * Teclado e arraste para o lado dentro do iframe do livro (os
     * listeners do Reader não recebem eventos de dentro dele). Os
     * listeners somem junto com o iframe de cada seção. A virada passa
     * pelo Reader quando possível, para animar.
     */
    const turn = (direction: TurnDirection) => {
      const onTurnPage = callbacksRef.current.onTurnPage;

      if (onTurnPage) onTurnPage(direction);
      else if (direction === "next") void rendition.next();
      else void rendition.prev();
    };

    rendition.hooks.content.register((contents: { document: Document }) => {
      markAlignedParagraphs(contents.document);
      contents.document.addEventListener("keydown", forwardKeyToReader);
      /* Toque no texto (não em link): o Reader mostra os botões do modo imersivo. */
      contents.document.addEventListener("click", (event) => {
        if (isPageTap(event.target)) callbacksRef.current.onTap?.();
      });

      if (!scrolled) {
        attachSwipe(contents.document, () => ({
          onPrevious: () => turn("previous"),
          onNext: () => turn("next"),
        }));
      }
    });

    rendition.on("relocated", (location: EpubLocation) => {
      if (relayoutRef.current > 0) return;

      const position = readLocation(book, rendition, tocEntries, epubCfi, location);

      if (!position) return;

      /* A âncora só anda quando sai da tela: redesenhar a mesma página não a muda. */
      const anchor = lastCfiRef.current;

      if (!anchor || !locationContains(epubCfi, location, anchor)) {
        lastCfiRef.current = position.progress.locator;
      }

      callbacksRef.current.onPageChange(position.pageInfo);

      /*
       * Durante a restauração da posição salva, o epub-ts pode passar
       * pelo início do livro; só a posição final vale (entregue depois
       * de restaurar, em show()).
       */
      if (progressEnabled) {
        callbacksRef.current.onProgressChange(position.progress);
      } else {
        restoredProgress = position.progress;
      }
    });

    callbacksRef.current.onReady({
      previous: () => void rendition.prev(),
      next: () => void rendition.next(),
      goToChapter: (href) => void rendition.display(href),
      goToLocator: (locator) => {
        if (isValidEpubLocator(locator)) void rendition.display(locator);
      },
    });

    async function show() {
      const target = lastCfiRef.current ?? initialLocatorRef.current;

      try {
        if (target && isValidEpubLocator(target) && getEpubPosition(book, target) !== null) {
          try {
            await rendition.display(target);
          } catch (error) {
            console.warn("Não foi possível restaurar a posição do EPUB:", error);
            await rendition.display();
          }
        } else {
          await rendition.display();
        }

        if (cancelled) return;

        progressEnabled = true;

        /*
         * O Reader precisa da posição atual (marcadores) desde o início.
         * É a própria posição salva: o salvamento automático, que só
         * avança, não grava nada por causa dela.
         */
        if (restoredProgress) {
          callbacksRef.current.onProgressChange(restoredProgress);
        }

        /*
         * Rolagem: a área que rola é do epub-ts; a barra do navegador sai
         * e entra a do app (ScrollRail, no EpubReader).
         */
        const scroller = scrolled ? rendition.manager?.container : null;

        scroller?.classList.add("scrollbar-none");
        callbacksRef.current.onScroller(scroller ?? null);
        callbacksRef.current.onShown();
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao abrir EPUB:", error);
          callbacksRef.current.onError("file");
        }
      }
    }

    void show();

    /* Estável (setState do EpubReader): a mesma ao desmontar. */
    const { onScroller } = callbacksRef.current;

    return () => {
      cancelled = true;
      onScroller(null);
      renditionRef.current = null;
      appliedRef.current = null;
      rendition.destroy();

      /* O book.destroy() destruiria de novo a rendition antiga. */
      if (book.rendition === rendition) {
        (book as { rendition?: unknown }).rendition = undefined;
      }
    };
  }, [
    loaded,
    flow,
    initialLocatorRef,
    areaRef,
    viewerRef,
    renditionRef,
    appliedRef,
    lastCfiRef,
    relayoutRef,
    displayRef,
    callbacksRef,
  ]);
}
