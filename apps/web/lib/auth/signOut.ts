"use client";

import { confirmDialog } from "@/components/common/confirmDialog";
import { clearBookCache } from "@/lib/books/cache";
import { clearOfflineData } from "@/lib/offline/books";
import { flushOfflineQueue, hasPendingOfflineOps } from "@/lib/offline/queue";

import { authClient } from "./client";

/* Tira do aparelho os livros baixados e os arquivos em cache (sair ou excluir a conta). */
export async function clearDeviceData() {
  await Promise.all([clearOfflineData(), clearBookCache()]);
}

/*
 * Sair da conta (menu da conta e botão Sair). Antes, sobe o que foi lido
 * offline e apaga os livros do aparelho: num aparelho emprestado, a próxima
 * pessoa não abre o que você baixou. Devolve false se a pessoa desistiu.
 */
export async function signOutAndClearDevice() {
  if (await hasPendingOfflineOps()) {
    const synced = await flushOfflineQueue({ force: true });

    if (
      !synced &&
      !(await confirmDialog({
        title: "Sair sem enviar as leituras?",
        message: "Há leituras feitas sem internet que ainda não subiram para a sua conta. Se sair agora, elas se perdem.",
        confirmLabel: "Sair assim mesmo",
      }))
    ) {
      return false;
    }
  }

  await clearDeviceData();
  await authClient.signOut();

  return true;
}
