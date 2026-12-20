import { File } from "expo-file-system";
import { useEffect, useState } from "react";

import { bookWorkDirectory, type BookFileInfo } from "./bookFile";
import { ComicArchiveError, openComicArchive, type ComicArchive } from "./comicArchive";

/*
 * Abre o CBZ do aparelho para o ComicReader e o WebtoonReader (só o índice;
 * as páginas saem do zip conforme o leitor pede) e fecha ao sair.
 */
export function useComicArchive(book: BookFileInfo, fileUri: string, onError: (message: string) => void) {
  const [archive, setArchive] = useState<ComicArchive | null>(null);

  useEffect(() => {
    let cancelled = false;
    let opened: ComicArchive | null = null;

    openComicArchive(new File(fileUri), bookWorkDirectory(book, "comics"))
      .then((value) => {
        if (cancelled) {
          value.close();
          return;
        }

        opened = value;
        setArchive(value);
      })
      .catch((error: unknown) => {
        if (!cancelled) onError(error instanceof ComicArchiveError ? error.message : "Não foi possível abrir o CBZ.");
      });

    return () => {
      cancelled = true;
      opened?.close();
    };
    // O livro e o arquivo definem o CBZ; trocar o onError não reabre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, book.filePath, fileUri]);

  return archive;
}

/* Endereço da imagem de uma página (null enquanto sai do zip). */
export function usePageUri(archive: ComicArchive | null, index: number) {
  const [state, setState] = useState<{ index: number; uri: string } | null>(null);

  useEffect(() => {
    if (!archive || index < 0 || index >= archive.pageCount) return;

    let cancelled = false;

    archive
      .pageUri(index)
      .then((uri) => {
        if (!cancelled) setState({ index, uri });
      })
      .catch((error: unknown) => console.warn("[leitor] página do CBZ:", error));

    return () => {
      cancelled = true;
    };
  }, [archive, index]);

  return state?.index === index ? state.uri : null;
}
