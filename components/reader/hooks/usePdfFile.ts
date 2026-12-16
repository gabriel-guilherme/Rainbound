"use client";

import { useCallback, useEffect, useState } from "react";
import { pdfjs } from "react-pdf";

import { fetchBookFile } from "@/lib/books/cache";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/* Proporção (largura / altura) de uma folha A4: usada até a do arquivo chegar. */
export const DEFAULT_PDF_ASPECT = 210 / 297;

export type PdfLoadError = "download" | "file";

/*
 * Arquivo PDF para o react-pdf (PdfReader e PdfScrollReader), pelo cache do
 * navegador (lib/books/cache.ts), como EPUB e CBZ. O objeto fica em estado
 * para o react-pdf não recarregar a cada render. O pdf.js transfere o
 * buffer para o worker (ele fica inutilizável aqui), então cada tentativa
 * busca uma cópia nova. `retryKey` vai como `key` do <Document>.
 */
export function usePdfFile(bookId: number, bookUrl: string) {
  const [file, setFile] = useState<{ data: Uint8Array } | null>(null);
  /* Falha ao baixar (rede) ou ao abrir (arquivo inválido; o <Document> avisa). */
  const [loadError, setLoadError] = useState<PdfLoadError | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetchBookFile(bookId, bookUrl)
      .then((data) => {
        if (!cancelled) setFile({ data: new Uint8Array(data) });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error("Erro ao baixar PDF:", error);
          setLoadError("download");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bookId, bookUrl, retryKey]);

  const retry = useCallback(() => {
    setFile(null);
    setLoadError(null);
    setRetryKey((previous) => previous + 1);
  }, []);

  return { file, loadError, setLoadError, retryKey, retry };
}

type PdfPageSource = {
  getPage: (pageNumber: number) => Promise<{
    getViewport: (options: { scale: number }) => { width: number; height: number };
  }>;
};

/*
 * Proporção (largura / altura) da primeira página do documento aberto (as
 * outras costumam ser iguais); A4 se não der para ler.
 */
export async function firstPageAspect(pdf: PdfPageSource) {
  try {
    const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });

    return width > 0 && height > 0 ? width / height : DEFAULT_PDF_ASPECT;
  } catch {
    return DEFAULT_PDF_ASPECT;
  }
}

/* Texto da tela de erro do PDF. */
export function pdfErrorMessage(kind: PdfLoadError) {
  return kind === "download"
    ? "Não foi possível baixar o arquivo. Verifique a conexão."
    : "O arquivo pode estar corrompido ou fora do padrão PDF.";
}
