"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import ePub from "@likecoin/epub-ts";

import { fetchBookFile } from "@/lib/books/cache";

import { buildTocEntries } from "../../readerUtils";
import type { Chapter } from "../../readerTypes";
import { loadLocations, locationsCacheKey } from "@rainbound/core/reading/epub/locations";
import { sanitizeEpubDocument } from "@rainbound/core/reading/epub/sanitize";

import type { EpubCallbacks, LoadedBook } from "./epubUtils";

/*
 * Baixa e abre o EPUB, gera as locations (com cache) e entrega o sumário
 * ao Reader. `retry` tenta de novo depois de um erro.
 */
export function useEpubBook(
  bookId: number,
  bookUrl: string,
  callbacksRef: RefObject<EpubCallbacks>,
) {
  const [loaded, setLoaded] = useState<LoadedBook | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const book = ePub();

    async function loadBook() {
      let data: ArrayBuffer;

      try {
        data = await fetchBookFile(bookId, bookUrl);
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao baixar EPUB:", error);
          callbacksRef.current.onError("download");
        }
        return;
      }

      try {
        await book.open(data);
        await book.ready;

        if (cancelled) return;

        /*
         * Limpa cada seção antes de ela virar HTML do iframe (o iframe
         * roda com scripts liberados; ver epubSanitize.ts).
         */
        book.spine.hooks.content.register((document: Document) => {
          sanitizeEpubDocument(document);
        });

        await loadLocations(book, locationsCacheKey(bookId, bookUrl));

        if (cancelled) return;

        const tocEntries = buildTocEntries(book);
        const chapters: Chapter[] = tocEntries.map((entry) => ({
          title: entry.title,
          href: entry.href,
          level: entry.level,
        }));

        callbacksRef.current.onContentsChange?.(chapters);
        setLoaded({ book, tocEntries });
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao abrir EPUB:", error);
          callbacksRef.current.onError("file");
        }
      }
    }

    const loading = loadBook();

    return () => {
      cancelled = true;

      /*
       * Não destruir no meio do open(): o epub-ts continua resolvendo
       * promessas internas e quebra se `book.loading` já tiver sido
       * apagado pelo destroy() (acontece no Strict Mode, que monta e
       * desmonta o efeito em seguida). Espera o carregamento terminar.
       */
      void loading.finally(() => book.destroy());
    };
  }, [bookId, bookUrl, retryKey, callbacksRef]);

  const retry = useCallback(() => {
    setLoaded(null);
    setRetryKey((previous) => previous + 1);
  }, []);

  return { loaded, retry };
}
