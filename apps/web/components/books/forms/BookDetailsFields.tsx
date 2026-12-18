"use client";

import { useState, useTransition } from "react";

import { removeBookFile } from "@/app/(main)/library/[id]/actions";
import ChoiceChips from "./ChoiceChips";
import InputBookFile from "./InputBookFile";
import RatingStars from "./RatingStars";
import ReadUrlField from "./ReadUrlField";
import FormError from "@/components/common/FormError";
import { typeOptions } from "@rainbound/core/books/labels";
import { statusChoices } from "@/components/books/statusColor";
import { supportsChapters, TRACK_BY_OPTIONS } from "@rainbound/core/chapters/rules";
import { formatStorageSize } from "@rainbound/core/books/files";
import { confirmDialog } from "@/components/common/confirmDialog";
import { labelClass } from "@/components/common/fieldStyles";
import type { ContentType, FileFormat, ReadingStatus } from "@rainbound/db/enums";

/*
 * Campos da aba Detalhes: tipo, status, nota, arquivo e, sem ele, o link para ler, com as mesmas
 * peças do cadastro (ChoiceChips, RatingStars). Todos salvam ao mudar.
 */
export default function BookDetailsFields({
  book,
  save,
}: {
  book: {
    id: number;
    type: ContentType;
    seriesId: number | null;
    byChapters: boolean;
    format: FileFormat | null;
    status: ReadingStatus;
    rating: number | null;
    filePath: string | null;
    fileSize: number | null;
    readUrl: string | null;
  };
  save: (form: HTMLFormElement | null) => void;
}) {
  const [isRemovingFile, startRemovingFile] = useTransition();
  const [removeFileError, setRemoveFileError] = useState("");

  /* Apaga só o arquivo; o livro continua na estante. */
  async function handleRemoveFile() {
    const confirmed = await confirmDialog({
      title: "Remover o arquivo?",
      message:
        "O livro continua na estante com o status, as notas e o progresso, mas não poderá mais ser lido no site (os marcadores também saem).",
      confirmLabel: "Remover arquivo",
    });

    if (!confirmed) return;

    setRemoveFileError("");

    startRemovingFile(async () => {
      try {
        await removeBookFile(book.id);
      } catch {
        setRemoveFileError("Não foi possível remover o arquivo. Tente de novo.");
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        {/* Livro de série segue o tipo dela (a chave recria ao entrar ou sair de uma). */}
        <ChoiceChips
          key={`${book.type}-${book.seriesId ?? "solo"}`}
          legend="Tipo"
          name="type"
          options={typeOptions}
          defaultValue={book.type}
          onChange={(_, form) => save(form)}
          disabled={Boolean(book.seriesId)}
          note={book.seriesId ? "Segue o tipo da série. Para mudar, mude o tipo na página da série." : undefined}
        />

        {/* Mangá/webtoon fora de série: volumes (como um livro) ou capítulos semanais. */}
        {supportsChapters(book.type) && !book.seriesId && (
          <ChoiceChips
            key={`track-${book.type}-${book.byChapters}`}
            legend="Acompanhar por"
            name="trackBy"
            options={TRACK_BY_OPTIONS}
            defaultValue={book.byChapters ? "chapters" : "volumes"}
            onChange={(_, form) => save(form)}
          />
        )}

        {/*
          * A chave recria as opções quando o status muda por fora
          * (registro de leitura), para não regravar o antigo.
          */}
        <ChoiceChips
          key={book.status}
          legend="Status"
          name="status"
          options={statusChoices}
          defaultValue={book.status}
          onChange={(_, form) => save(form)}
        />

        <RatingStars defaultValue={book.rating} onChange={(_, form) => save(form)} />
      </div>

      <div className="flex flex-col">
        <span className={labelClass}>Arquivo</span>

        <InputBookFile
          label={
            book.format
              ? `Substituir arquivo (${book.format})`
              : "Adicionar arquivo para ler no site"
          }
          onFileSelected={(input) => save(input.form)}
        />

        {book.filePath && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={handleRemoveFile}
              disabled={isRemovingFile}
              className="text-sm text-danger underline-offset-4 hover:underline disabled:cursor-wait disabled:opacity-60"
            >
              {isRemovingFile ? "Removendo..." : "Remover arquivo"}
            </button>

            <span className="text-xs font-normal text-contrast/50">
              {book.fileSize
                ? `Libera ${formatStorageSize(book.fileSize)} do seu espaço. `
                : "Libera espaço. "}
              O livro fica na estante com status e progresso.
            </span>
          </div>
        )}

        <FormError message={removeFileError} size="xs" className="mt-2 font-normal" />
      </div>

      {!book.filePath && <ReadUrlField defaultValue={book.readUrl} />}
    </>
  );
}
