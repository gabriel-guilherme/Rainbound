"use client";

import { useEffect } from "react";

import { BASE_FONT_SIZE, MIN_SPREAD_WIDTH, buildBookTheme, computeEpubFrame } from "@rainbound/core/reading/epub/theme";

import { readBookColors, spreadMode, typographyKey, type EpubDisplayValues, type EpubRefs } from "./epubUtils";

const SETTLE_MS = 100;
/* A página some na hora (antes de o texto refluído ser desenhado) e só a volta anima. */
const SHOW_MS = 250;

function sizeOf(element: HTMLElement) {
  return `${element.clientWidth}x${element.clientHeight}`;
}

function nextFrames(count: number) {
  return new Promise<void>((resolve) => {
    const step = (left: number) => {
      if (left === 0) resolve();
      else requestAnimationFrame(() => step(left - 1));
    };

    step(count);
  });
}

/*
 * Tema, texto, margens e tamanho da área na rendition montada: cores só
 * trocam o CSS; o resto repagina e volta à âncora (lastCfiRef).
 *
 * Do primeiro sinal de mudança de tamanho até a área assentar, as posições
 * do epub-ts são de telas intermediárias e ficam ignoradas (relayoutRef); no
 * fim, a página é refeita na âncora. Enquanto isso ela fica escondida, para
 * não aparecer o texto refluindo.
 */
export function useEpubAppearance(
  active: boolean,
  { zoom, theme, epub }: EpubDisplayValues,
  refs: EpubRefs,
) {
  const { areaRef, viewerRef, renditionRef, appliedRef, lastCfiRef, relayoutRef, displayRef } = refs;

  useEffect(() => {
    const area = areaRef.current;
    const viewer = viewerRef.current;

    if (!active || !area || !viewer) return;

    function setPageVisible(visible: boolean) {
      viewer!.style.transitionDuration = visible ? `${SHOW_MS}ms` : "0ms";
      viewer!.style.opacity = visible ? "" : "0";
    }

    function finishRelayout() {
      relayoutRef.current = Math.max(0, relayoutRef.current - 1);

      if (relayoutRef.current > 0) return;

      setPageVisible(true);
      void renditionRef.current?.reportLocation();
    }

    async function apply(sizeChanged: boolean) {
      const rendition = renditionRef.current;
      const applied = appliedRef.current;

      if (!rendition || !applied || !area || !viewer) return;

      const { zoom, theme, epub } = displayRef.current;
      const typography = typographyKey(epub);
      const frame = computeEpubFrame(area.clientWidth, zoom, epub);
      const frameChanged =
        frame.width !== applied.frame.width || frame.gap !== applied.frame.gap;
      const relayout = frameChanged || zoom !== applied.zoom || typography !== applied.typography;

      rendition.themes.default(buildBookTheme(readBookColors(viewer), theme, epub));

      if (zoom !== applied.zoom) {
        rendition.themes.fontSize(`${BASE_FONT_SIZE * zoom}px`);
      }

      appliedRef.current = { zoom, frame, typography };

      if ((!relayout && !sizeChanged) || !area.clientWidth || !area.clientHeight) return;

      relayoutRef.current += 1;

      try {
        setPageVisible(false);
        viewer.style.width = `${frame.width}px`;
        rendition.manager.settings.gap = frame.gap;
        rendition.spread(spreadMode(epub), MIN_SPREAD_WIDTH);
        rendition.resize();
        rendition.manager.updateLayout();
        rendition.clear();
        await rendition.display(lastCfiRef.current ?? undefined);
        /*
         * O epub-ts lê a posição num requestAnimationFrame depois de cada
         * display: sem esperar, uma leitura atrasada de tela intermediária
         * trocava a âncora e cada giro recuava uma página.
         */
        await rendition.reportLocation();
        await nextFrames(2);
      } catch (error) {
        console.warn("Não foi possível voltar ao trecho do EPUB:", error);
      } finally {
        finishRelayout();
      }
    }

    void apply(false);

    let lastSize = sizeOf(area);
    let timeoutId: number | undefined;
    let pending = false;

    function settle() {
      pending = false;

      const size = sizeOf(area!);
      const changed = size !== lastSize && area!.clientWidth > 0 && area!.clientHeight > 0;

      if (changed) lastSize = size;

      if (changed) void apply(true);

      finishRelayout();
    }

    function onResizeSignal() {
      if (sizeOf(area!) !== lastSize) setPageVisible(false);

      if (!pending) {
        pending = true;
        relayoutRef.current += 1;
      }

      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(settle, SETTLE_MS);
    }

    const observer = new ResizeObserver(onResizeSignal);

    observer.observe(area);
    window.addEventListener("resize", onResizeSignal);
    window.addEventListener("orientationchange", onResizeSignal);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
      window.removeEventListener("resize", onResizeSignal);
      window.removeEventListener("orientationchange", onResizeSignal);

      if (pending) relayoutRef.current = Math.max(0, relayoutRef.current - 1);
    };
  }, [
    active,
    theme,
    zoom,
    epub.epubFont,
    epub.epubLineHeight,
    epub.epubAlign,
    epub.epubMargins,
    epub.epubSpread,
    epub.epubFlow,
    areaRef,
    viewerRef,
    renditionRef,
    appliedRef,
    lastCfiRef,
    relayoutRef,
    displayRef,
  ]);
}
