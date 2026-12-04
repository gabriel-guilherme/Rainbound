"use client";

import { useState, useTransition } from "react";

import { updateBook } from "@/app/(main)/library/[id]/actions";
import { prepareBookFormData, UploadError } from "@/lib/books/clientUpload";

export type SaveState = "idle" | "saving" | "saved" | "error";

const DEFAULT_SAVE_ERROR = "Não foi possível salvar. Tente de novo.";

const saveStateLabel: Record<SaveState, string> = {
  idle: "As alterações são salvas automaticamente",
  saving: "Salvando...",
  saved: "Alterações salvas",
  error: DEFAULT_SAVE_ERROR,
};

/*
 * Salvamento automático da página do livro: envia o formulário inteiro
 * (com capa e arquivo, se escolhidos) e devolve a mensagem de estado.
 * Com `coverFromFile` (livro sem capa), um arquivo novo também dá a capa.
 */
export function useBookAutoSave({ coverFromFile = false }: { coverFromFile?: boolean } = {}) {
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState(DEFAULT_SAVE_ERROR);
  const [progressLabel, setProgressLabel] = useState("");
  const [, startTransition] = useTransition();

  function save(form: HTMLFormElement | null) {
    if (!form) {
      return;
    }

    const formData = new FormData(form);

    /*
     * Capa e arquivo já foram enviados neste FormData; limpa os inputs
     * para não reenviar os mesmos arquivos a cada campo salvo depois.
     */
    form
      .querySelectorAll<HTMLInputElement>('input[type="file"]')
      .forEach((input) => {
        input.value = "";
      });

    setState("saving");
    setProgressLabel("");

    startTransition(async () => {
      try {
        await updateBook(await prepareBookFormData(formData, setProgressLabel, { coverFromFile }));
        setState("saved");
      } catch (caught) {
        setError(caught instanceof UploadError ? caught.message : DEFAULT_SAVE_ERROR);
        setState("error");
      }
    });
  }

  const message =
    state === "error"
      ? error
      : state === "saving" && progressLabel
        ? progressLabel
        : saveStateLabel[state];

  return { save, saveState: state, saveMessage: message };
}
