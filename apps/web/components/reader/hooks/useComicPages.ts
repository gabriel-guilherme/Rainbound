"use client";

import { useEffect, useState } from "react";

import { fetchBookFile } from "@/lib/books/cache";
import { getImageType, isComicPage, sortComicPages, unzipAsync } from "@rainbound/core/books/comicFiles";

export type ComicLoadError = "download" | "file" | "empty";

/*
 * Baixa (com o cache do navegador, lib/books/cache.ts) e descompacta um
 * CBZ (fflate, em worker): devolve uma URL local por página, em ordem
 * natural de nome (página 2 antes da 10). Serve ao ComicReader e ao
 * WebtoonReader.
 */
export function useComicPages(bookId: number, bookUrl: string) {
  const [pages, setPages] = useState<string[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  /* Motivo do erro mostrado na tela. */
  const [errorKind, setErrorKind] = useState<ComicLoadError>("file");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let urls: string[] = [];

    async function load() {
      let data: ArrayBuffer;

      try {
        data = await fetchBookFile(bookId, bookUrl);
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao baixar CBZ:", error);
          setErrorKind("download");
          setStatus("error");
        }
        return;
      }

      try {
        if (cancelled) return;

        const files = await unzipAsync(new Uint8Array(data), (file) => isComicPage(file.name));

        if (cancelled) return;

        const names = sortComicPages(Object.keys(files));

        if (names.length === 0) {
          setErrorKind("empty");
          setStatus("error");
          return;
        }

        urls = names.map((name) =>
          URL.createObjectURL(new Blob([files[name] as BlobPart], { type: getImageType(name) })),
        );

        setPages(urls);
        setStatus("ready");
      } catch (error) {
        if (!cancelled) {
          console.error("Erro ao abrir CBZ:", error);
          setErrorKind("file");
          setStatus("error");
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [bookId, bookUrl, retryKey]);

  function retry() {
    setStatus("loading");
    setRetryKey((previous) => previous + 1);
  }

  return { pages, status, errorKind, retry };
}

/* Mensagem da tela de erro para cada motivo. */
export function comicErrorMessage(kind: ComicLoadError) {
  if (kind === "download") return "Não foi possível baixar o arquivo. Verifique a conexão.";
  if (kind === "empty") return "Nenhuma imagem encontrada no arquivo.";
  return "O arquivo pode estar corrompido ou fora do padrão CBZ.";
}
