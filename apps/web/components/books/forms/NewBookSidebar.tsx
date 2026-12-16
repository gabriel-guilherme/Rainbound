"use client";

import { useEffect, useState } from "react";

import { getMyStorageUsage } from "@/app/(main)/library/actions";
import StorageMeter from "@/components/library/StorageMeter";
import type { ContentType, ReadingStatus } from "@rainbound/db/enums";
import { parsePageCount } from "@rainbound/core/books/labels";
import type { SpineBook } from "@rainbound/core/books/spine";

import InputBookCover from "./InputBookCover";
import InputBookFile from "./InputBookFile";
import ReadUrlField from "./ReadUrlField";
import ShelfPreview from "./ShelfPreview";
import type { FileCover } from "./useFileCover";

/*
 * Coluna da esquerda do cadastro: capa (do catálogo, escolhida à mão ou
 * tirada do arquivo), arquivo com o espaço da conta, link de leitura fora
 * do site e a prévia do livro na prateleira entre os da pessoa.
 */
export default function NewBookSidebar({
  book,
  fileCover,
  neighbors,
}: {
  book: {
    title: string;
    creator: string;
    type: ContentType;
    status: ReadingStatus;
    pageCount: string;
    coverUrl: string;
  };
  fileCover: FileCover;
  neighbors: SpineBook[];
}) {
  /* Espaço usado e limite, mostrados junto do campo de arquivo. */
  const [storage, setStorage] = useState<Awaited<
    ReturnType<typeof getMyStorageUsage>
  > | null>(null);

  useEffect(() => {
    getMyStorageUsage()
      .then(setStorage)
      .catch(() => setStorage(null));
  }, []);

  return (
    <div data-tour="add-cover" className="flex flex-col gap-4">
      <div className="relative mx-auto flex aspect-[7/10] w-full max-w-64 md:max-w-none">
        <InputBookCover
          src={book.coverUrl || fileCover.previewUrl}
          alt={`Capa de ${book.title}`}
          onFileSelected={fileCover.onOwnCover}
        />
      </div>

      {fileCover.note && <p className="-mt-2 text-center text-xs text-contrast/55">{fileCover.note}</p>}

      <InputBookFile label="Juntar o arquivo (opcional)" onFileSelected={fileCover.onBookFile} />

      {storage && <StorageMeter used={storage.used} limit={storage.limit} />}

      <p className="text-xs text-contrast/55">
        Vai ler em outro lugar? Cadastre sem arquivo e registre as páginas lidas na página do
        livro.
      </p>

      <ReadUrlField />

      <ShelfPreview
        draft={{
          title: book.title,
          creator: book.creator,
          type: book.type,
          status: book.status,
          pageCount: parsePageCount(book.pageCount),
        }}
        neighbors={neighbors}
      />
    </div>
  );
}
