"use client";

import { FileText, Upload } from "lucide-react";
import { useState } from "react";

import FormError from "@/components/common/FormError";
import {
  BOOK_FILE_ACCEPT,
  CBR_UPLOAD_ENABLED,
  formatFileSize,
  formatStorageSize,
  getMaxSelectableSize,
  getSelectableFileExtension,
  MAX_BOOK_FILE_SIZE,
  MAX_CBR_SOURCE_SIZE,
  MAX_COMIC_SOURCE_SIZE,
  SELECTABLE_FORMATS_LABEL,
} from "@rainbound/core/books/files";

type InputBookFileProps = {
  label?: string;
  required?: boolean;
  onFileSelected?: (input: HTMLInputElement) => void;
};

export default function InputBookFile({
  label = "Selecionar arquivo",
  required = false,
  onFileSelected,
}: InputBookFileProps) {
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      setFileName("");
      return;
    }

    const extension = getSelectableFileExtension(file.name);

    if (!extension) {
      setError(`Use um arquivo ${SELECTABLE_FORMATS_LABEL}.`);
      event.target.value = "";
      setFileName("");
      return;
    }

    const maxSize = getMaxSelectableSize(extension);

    if (file.size > maxSize) {
      setError(`O arquivo deve ter no máximo ${formatStorageSize(maxSize)}.`);
      event.target.value = "";
      setFileName("");
      return;
    }

    setError("");
    setFileName(file.name);
    onFileSelected?.(event.target);
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-center gap-3 border border-dashed border-contrast/25 bg-darkest px-4 py-3 text-sm text-contrast transition-colors hover:border-danger/70 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-interaction">
        {fileName ? (
          <FileText size={18} aria-hidden="true" className="shrink-0 text-interaction" />
        ) : (
          <Upload size={18} aria-hidden="true" className="shrink-0 text-contrast/60" />
        )}

        <span className={`truncate ${fileName ? "" : "text-contrast/70"}`}>
          {fileName || label}
        </span>

        <input
          type="file"
          name="bookFile"
          required={required}
          accept={BOOK_FILE_ACCEPT}
          onChange={handleChange}
          className="sr-only"
        />
      </label>

      {error ? (
        <FormError message={error} size="xs" />
      ) : (
        !fileName && (
          <p className="text-xs text-contrast/40">
            {CBR_UPLOAD_ENABLED ? (
              <>
                EPUB ou PDF até {formatFileSize(MAX_BOOK_FILE_SIZE)}; CBZ até{" "}
                {formatFileSize(MAX_COMIC_SOURCE_SIZE)} e CBR até {formatStorageSize(MAX_CBR_SOURCE_SIZE)} (as
                páginas são otimizadas no envio e o CBR vira CBZ; o resultado precisa ficar com até{" "}
                {formatFileSize(MAX_BOOK_FILE_SIZE)})
              </>
            ) : (
              <>
                EPUB ou PDF até {formatFileSize(MAX_BOOK_FILE_SIZE)}; CBZ até{" "}
                {formatFileSize(MAX_COMIC_SOURCE_SIZE)} (as páginas são otimizadas no envio)
              </>
            )}
          </p>
        )
      )}
    </div>
  );
}
