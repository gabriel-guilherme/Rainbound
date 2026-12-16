"use client";

import { useEffect } from "react";

import type { ReaderDisplayProps } from "../../readerTypes";
import { BASE_FONT_SIZE, MIN_SPREAD_WIDTH, buildBookTheme, computeEpubFrame } from "./epubTheme";
import { spreadMode, typographyKey, type EpubRefs } from "./epubUtils";

/*
 * Aparência na rendition já montada: tema, fonte, entrelinha,
 * alinhamento, margens, tamanho do texto e largura da área. Cores só
 * trocam o CSS; o resto muda a paginação, e o livro volta para o mesmo
 * trecho.
 *
 * O epub-ts só repagina no `resize` da janela; aqui a área também muda
 * sem a janela mudar (modo tela cheia do celular esconde cabeçalho,
 * rodapé e setas), por isso o ResizeObserver.
 */
export function useEpubAppearance(
  active: boolean,
  { zoom, theme, epub }: ReaderDisplayProps,
  refs: EpubRefs,
) {
  const { areaRef, viewerRef, renditionRef, appliedRef, lastCfiRef, displayRef } = refs;

  useEffect(() => {
    const area = areaRef.current;
    const viewer = viewerRef.current;

    if (!active || !area || !viewer) return;

    /* true: refez a paginação. */
    function apply() {
      const rendition = renditionRef.current;
      const applied = appliedRef.current;

      if (!rendition || !applied || !area || !viewer) return false;

      const { zoom, theme, epub } = displayRef.current;
      const typography = typographyKey(epub);
      const frame = computeEpubFrame(area.clientWidth, zoom, epub);
      const frameChanged =
        frame.width !== applied.frame.width || frame.gap !== applied.frame.gap;
      const relayout = frameChanged || zoom !== applied.zoom || typography !== applied.typography;

      rendition.themes.default(buildBookTheme(viewer, theme, epub));

      if (zoom !== applied.zoom) {
        rendition.themes.fontSize(`${BASE_FONT_SIZE * zoom}px`);
      }

      appliedRef.current = { zoom, frame, typography };

      if (!relayout || !area.clientWidth || !area.clientHeight) return false;

      viewer.style.width = `${frame.width}px`;
      rendition.manager.settings.gap = frame.gap;
      /* Recalcula colunas e páginas com o tamanho e o espaço novos. */
      rendition.spread(spreadMode(epub), MIN_SPREAD_WIDTH);
      rendition.manager.updateLayout();
      rendition.clear();
      void rendition.display(lastCfiRef.current ?? undefined).catch((error: unknown) => {
        console.warn("Não foi possível voltar ao trecho do EPUB:", error);
      });

      return true;
    }

    apply();

    let lastSize = `${area.clientWidth}x${area.clientHeight}`;
    let timeoutId: number | undefined;

    const observer = new ResizeObserver(() => {
      window.clearTimeout(timeoutId);

      timeoutId = window.setTimeout(() => {
        const size = `${area.clientWidth}x${area.clientHeight}`;

        if (size === lastSize || !area.clientWidth || !area.clientHeight) {
          return;
        }

        lastSize = size;

        if (!apply()) renditionRef.current?.resize();
      }, 100);
    });

    observer.observe(area);

    return () => {
      window.clearTimeout(timeoutId);
      observer.disconnect();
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
    displayRef,
  ]);
}
