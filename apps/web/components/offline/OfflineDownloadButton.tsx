"use client";

import { Check, CloudDownload, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import FormError from "@/components/common/FormError";
import { getOfflineBookPackage } from "@/app/read/actions";
import { getOfflineBook, removeOfflineBook, subscribeOfflineBooks } from "@/lib/offline/books";
import { isOfflineStorageSupported } from "@/lib/offline/db";
import { OfflineDownloadError, saveOfflineBook } from "@/lib/offline/download";
import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

type State =
  | { kind: "checking" }
  | { kind: "idle"; error?: string }
  | { kind: "downloading"; ratio: number | null }
  | { kind: "saved" };

function describeError(error: unknown) {
  if (error instanceof OfflineDownloadError) {
    return error.reason === "quota"
      ? "Não há espaço no aparelho para este livro."
      : "Não foi possível baixar o arquivo. Confira a internet e tente de novo.";
  }

  return "Não foi possível guardar o livro no aparelho. Tente de novo.";
}

/*
 * "Baixar para ler offline" na página do livro: guarda o arquivo e os
 * dados do leitor no aparelho (lib/offline/download.ts). Baixado, vira o selo
 * "Disponível offline" com o link para a lista e o botão de remover.
 */
export default function OfflineDownloadButton({ bookId }: { bookId: number }) {
  const [state, setState] = useState<State>({ kind: "checking" });
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!isOfflineStorageSupported()) {
      setSupported(false);
      return;
    }

    const check = () => {
      getOfflineBook(bookId)
        .then((book) =>
          setState((current) =>
            current.kind === "downloading" ? current : book ? { kind: "saved" } : { kind: "idle" },
          ),
        )
        .catch(() => setSupported(false));
    };

    check();

    return subscribeOfflineBooks(check);
  }, [bookId]);

  if (!supported || state.kind === "checking") return null;

  async function download() {
    setState({ kind: "downloading", ratio: null });

    let pkg: Awaited<ReturnType<typeof getOfflineBookPackage>>;

    try {
      pkg = await getOfflineBookPackage(bookId);
    } catch (error) {
      console.error("Erro ao preparar o livro para ler offline:", error);
      setState({ kind: "idle", error: "Não foi possível preparar o livro. Tente de novo." });
      return;
    }

    try {
      await saveOfflineBook(pkg, (ratio) => setState({ kind: "downloading", ratio }));
      setState({ kind: "saved" });
    } catch (error) {
      console.error("Erro ao baixar o livro para ler offline:", error);
      setState({ kind: "idle", error: describeError(error) });
    }
  }

  async function remove() {
    await removeOfflineBook(bookId);
    setState({ kind: "idle" });
  }

  if (state.kind === "saved") {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <a
          href={OFFLINE_PATH}
          className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-contrast/80 ring-1 ring-inset ring-contrast/25 transition-colors hover:bg-contrast/10 hover:text-contrast"
          title="Ver os livros no aparelho"
        >
          <Check size={14} aria-hidden="true" />
          Disponível offline
        </a>
        <button
          type="button"
          onClick={remove}
          className="inline-flex cursor-pointer items-center gap-1 text-xs text-contrast/60 transition-colors hover:text-danger"
        >
          <Trash2 size={13} aria-hidden="true" />
          Remover do aparelho
        </button>
      </div>
    );
  }

  const isDownloading = state.kind === "downloading";
  const percent = isDownloading && state.ratio !== null ? Math.round(state.ratio * 100) : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={download}
        disabled={isDownloading}
        className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-medium text-contrast/70 ring-1 ring-inset ring-contrast/25 transition-colors hover:bg-contrast/10 hover:text-contrast disabled:cursor-wait"
      >
        <CloudDownload size={14} aria-hidden="true" />
        {isDownloading
          ? percent === null
            ? "Baixando..."
            : `Baixando... ${percent}%`
          : "Baixar para ler offline"}
      </button>

      {state.kind === "idle" && <FormError message={state.error} size="xs" />}
    </div>
  );
}
