"use client";

import { Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import ProgressBar from "@/components/books/ProgressBar";
import ConfirmSubmitButton from "@/components/common/ConfirmSubmitButton";
import { DEFAULT_COVER } from "@rainbound/core/books/labels";

/*
 * Cartão de um livro na página /offline: capa, título, progresso, o botão
 * de ler e a lixeira (com confirmação). Usado pelos livros baixados
 * (OfflineBookItem) e pelos que só têm leituras a sincronizar
 * (PendingBookItem).
 */
export default function OfflineBookCard({
  title,
  coverSrc,
  details,
  percentage,
  pendingText,
  readAction,
  removeLabel,
  confirmMessage,
  onRemove,
}: {
  title: string;
  coverSrc: string | null;
  /* Linha abaixo do título (formato e tamanho do arquivo). */
  details?: string;
  /* Null: sem barra de progresso. */
  percentage: number | null;
  /* O que espera a internet para subir. */
  pendingText?: string;
  readAction: ReactNode;
  removeLabel: string;
  /* Pergunta antes de remover. */
  confirmMessage: string;
  onRemove: () => void;
}) {
  /* Capa que não carregou (ex.: sem internet): usa a padrão. */
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const src = coverSrc && coverSrc !== failedSrc ? coverSrc : DEFAULT_COVER;

  return (
    <li className="flex gap-4 bg-primary p-3 sm:p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- capa do aparelho (blob) ou já otimizada */}
      <img
        src={src}
        alt=""
        onError={() => setFailedSrc(coverSrc)}
        className="aspect-[7/10] w-16 shrink-0 self-start object-cover shadow-hard sm:w-20"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="min-w-0">
          <h2 className="title-shelf truncate text-2xl">{title}</h2>
          {details && <p className="text-xs text-contrast/60">{details}</p>}
          {pendingText && <p className="text-xs text-danger">{pendingText}</p>}
        </div>

        {percentage !== null && (
          <div className="w-full max-w-60">
            <ProgressBar percentage={percentage} />
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          {readAction}

          <form action={onRemove}>
            <ConfirmSubmitButton
              message={confirmMessage}
              confirmLabel={removeLabel}
              className="flex size-10 cursor-pointer items-center justify-center text-contrast/60 transition-colors hover:bg-contrast/10 hover:text-danger"
            >
              <Trash2 size={18} aria-hidden="true" />
              <span className="sr-only">{`${removeLabel}: ${title}`}</span>
            </ConfirmSubmitButton>
          </form>
        </div>
      </div>
    </li>
  );
}
