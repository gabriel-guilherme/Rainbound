import { useSyncExternalStore } from "react";

/*
 * O app ficou abaixo da versão mínima: a API respondeu 426 (APP_OUTDATED) a
 * algum pedido (lib/api.ts). Guarda a mensagem da API; o layout raiz cobre
 * tudo com a tela de atualizar enquanto houver uma.
 */

let message: string | null = null;
const listeners = new Set<() => void>();

export function markAppOutdated(text: string) {
  if (message === text) return;

  message = text;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

export function useAppOutdated() {
  return useSyncExternalStore(subscribe, () => message);
}
