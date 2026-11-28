"use client";

import { useState, useTransition } from "react";

import { removeBookFile } from "@/app/(main)/library/[id]/actions";
import InputBookFile from "./InputBookFile";
import { statusLabel, statusOptions, typeOptions } from "@/lib/books/labels";
import { formatStorageSize } from "@/lib/books/files";
import { fieldClass as stylePattern, labelClass } from "@/components/common/fieldStyles";
import type { ContentType, FileFormat, ReadingStatus } from "@/generated/prisma/enums";

/*
 * Campos da aba Detalhes: tipo, status, nota e arquivo. Selects e arquivo
 * salvam no onChange; a nota salva ao perder o foco (onBlur do formulário).
 */
export default function BookDetailsFields({
  book,
  save,
}: {
  book: {
    id: number;
    type: ContentType;
    format: FileFormat | null;
    status: ReadingStatus;
    rating: number | null;
    filePath: string | null;
    fileSize: number | null;
  };
  save: (form: HTMLFormElement | null) => void;
}) {
  const [isRemovingFile, startRemovingFile] = useTransition();
  const [removeFileError, setRemoveFileError] = useState("");

  /* Apaga só o arquivo; o livro continua na estante. */
  function handleRemoveFile() {
    const message =
      "Remover o arquivo deste livro? O livro continua na estante com o " +
      "status, as notas e o progresso, mas não poderá mais ser lido no site " +
      "(os marcadores também saem).";

    if (!confirm(message)) {
      return;
    }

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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col">
          <label htmlFor="type" className={labelClass}>
            Tipo
          </label>

          <select
            id="type"
            name="type"
            defaultValue={book.type}
            onChange={(e) => save(e.currentTarget.form)}
            className={`${stylePattern} cursor-pointer`}
          >
            {typeOptions.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="status" className={labelClass}>
            Status
          </label>

          {/*
            * A chave recria o select quando o status muda por fora
            * (registro de leitura), para ele não regravar o antigo.
            */}
          <select
            key={book.status}
            id="status"
            name="status"
            defaultValue={book.status}
            onChange={(e) => save(e.currentTarget.form)}
            className={`${stylePattern} cursor-pointer`}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {statusLabel[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label htmlFor="rating" className={labelClass}>
            Nota (0–5)
          </label>

          <input
            id="rating"
            type="number"
            name="rating"
            defaultValue={book.rating ?? 0}
            min={0}
            max={5}
            className={`${stylePattern} text-center`}
          />
        </div>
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

        {removeFileError && (
          <p role="alert" className="mt-2 text-xs font-normal text-danger">
            {removeFileError}
          </p>
        )}
      </div>
    </>
  );
}
