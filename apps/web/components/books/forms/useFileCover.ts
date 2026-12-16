"use client";

import { useEffect, useRef, useState } from "react";

import { extractFileCover } from "@/lib/books/fileCover";
import { getSelectableFileExtension } from "@rainbound/core/books/files";

/*
 * Capa tirada do arquivo escolhido no cadastro (lib/books/fileCover.ts).
 * Só vale sem capa do catálogo (`hasCatalogCover`) e sem uma escolhida à
 * mão; o contador descarta a leitura de um arquivo que já foi trocado por
 * outro. CBR não abre aqui: a capa sai do CBZ convertido, no envio
 * (`coverFromFile` para o prepareBookFormData).
 */
export type FileCover = ReturnType<typeof useFileCover>;

export function useFileCover(hasCatalogCover: boolean) {
  const [fileCover, setFileCover] = useState<{ file: File; url: string } | null>(null);
  const [reading, setReading] = useState(false);
  const [ownCover, setOwnCover] = useState(false);
  const [cbrSelected, setCbrSelected] = useState(false);
  const request = useRef(0);

  useEffect(() => () => {
    if (fileCover) URL.revokeObjectURL(fileCover.url);
  }, [fileCover]);

  async function onBookFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    const current = ++request.current;

    setFileCover(null);
    setReading(false);

    const isCbr = file ? getSelectableFileExtension(file.name) === "cbr" : false;

    setCbrSelected(isCbr);
    if (!file || isCbr) return;

    setReading(true);
    const cover = await extractFileCover(file);

    if (current !== request.current) return;

    setReading(false);
    setFileCover(cover ? { file: cover, url: URL.createObjectURL(cover) } : null);
  }

  const free = !hasCatalogCover && !ownCover;
  const uses = free && fileCover !== null;
  const coverFromFile = free && cbrSelected;

  /* Põe a capa do arquivo no envio, se nenhuma imagem foi escolhida. */
  function applyTo(formData: FormData) {
    const chosen = formData.get("cover");

    if (uses && fileCover && !(chosen instanceof File && chosen.size > 0)) {
      formData.set("cover", fileCover.file);
    }
  }

  const note = !free
    ? null
    : reading
      ? "Procurando a capa no arquivo..."
      : coverFromFile
        ? "A capa sai da primeira página do arquivo, ao enviar."
        : uses
          ? "Capa tirada do arquivo; clique nela para trocar."
          : null;

  return {
    previewUrl: uses ? fileCover?.url : undefined,
    note,
    coverFromFile,
    onBookFile,
    onOwnCover: () => setOwnCover(true),
    applyTo,
  };
}
