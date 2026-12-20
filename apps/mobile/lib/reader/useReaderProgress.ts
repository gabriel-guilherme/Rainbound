import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import type { ReaderProgress } from "@rainbound/core/reading/readerData";
import { isProgressAhead } from "@rainbound/core/reading/readerRules";

import { saveProgress, setProgress } from "./queries";

/* Espera depois da última mudança de página antes de enviar. */
const SAVE_DELAY_MS = 800;

/*
 * Salva o progresso como o leitor do site: com espera, só quando avança
 * (voltar páginas para reler não muda o salvo; a regra é a mesma do
 * servidor). O que ainda não foi enviado sai ao ir para o segundo plano e
 * ao fechar o leitor. `forceSave` grava a posição mesmo para trás ("Salvar
 * aqui"). Sem internet, o envio falha e fica para a próxima mudança; a fila
 * offline vem com a leitura sem internet.
 */
export function useReaderProgress(bookId: number, progress: ReaderProgress | null, initialSaved: ReaderProgress | null) {
  const [saved, setSaved] = useState(initialSaved);
  const savedRef = useRef(initialSaved);
  const pendingRef = useRef<ReaderProgress | null>(null);

  const markSaved = useCallback((value: ReaderProgress | null) => {
    savedRef.current = value;
    setSaved(value);
  }, []);

  const flush = useCallback(() => {
    const pending = pendingRef.current;

    pendingRef.current = null;
    if (!pending || !isProgressAhead(pending, savedRef.current)) return;

    const previous = savedRef.current;

    markSaved(pending);
    saveProgress(bookId, pending).catch((error) => {
      console.warn("[leitor] progresso não salvo:", error);
      /* Volta a esperar: a próxima mudança (ou a saída) tenta de novo. */
      if (savedRef.current === pending) {
        markSaved(previous);
        pendingRef.current ??= pending;
      }
    });
  }, [bookId, markSaved]);

  const forceSave = useCallback(
    async (value: ReaderProgress) => {
      const previous = savedRef.current;

      pendingRef.current = null;
      markSaved(value);

      try {
        await setProgress(bookId, value);
      } catch (error) {
        markSaved(previous);
        throw error;
      }
    },
    [bookId, markSaved],
  );

  useEffect(() => {
    if (!progress) return;

    pendingRef.current = progress;

    const timeout = setTimeout(flush, SAVE_DELAY_MS);

    return () => clearTimeout(timeout);
  }, [progress, flush]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") flush();
    });

    return () => {
      subscription.remove();
      flush();
    };
  }, [flush]);

  return { saved, forceSave };
}
