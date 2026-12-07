import { after } from "next/server";

import { prisma } from "@/lib/services/prisma";

import { EXPLORE_STATS_MAX_AGE_MS } from "./rules";

/*
 * Números do Explorar já calculados (view explore_item_stats, criada numa
 * migration): as listas de todo mundo leem dela em vez de agregar todos os
 * livros a cada visita. Atualiza em segundo plano depois que a resposta sai:
 * - numa visita ao Explorar, se passou de EXPLORE_STATS_MAX_AGE_MS (o que
 *   não passa pela ligação, como nota e status, chega assim);
 * - depois de cadastrar, mexer em séries, apagar livros e trocar a
 *   privacidade (lib/works/link.ts) e de excluir uma conta, para o que saiu
 *   não ficar contando.
 * Uma atualização por vez (trava no banco); se outra está rodando, pula.
 */

const LOCK_KEY = "explore_item_stats";

export async function refreshExploreStats() {
  try {
    /* A trava é da transação: solta sozinha no fim, em qualquer conexão do pool. */
    await prisma.$transaction(
      async (tx) => {
        const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`
          SELECT pg_try_advisory_xact_lock(hashtext(${LOCK_KEY})) AS locked
        `;

        if (!locked) return;

        /* CONCURRENTLY: as listas continuam lendo a versão anterior enquanto isso roda. */
        await tx.$executeRaw`REFRESH MATERIALIZED VIEW CONCURRENTLY "explore_item_stats"`;
      },
      { timeout: 60_000 },
    );
  } catch (error) {
    console.error("Atualização dos números do Explorar falhou:", error);
  }
}

async function refreshIfStale() {
  try {
    const [row] = await prisma.$queryRaw<{ refreshed_at: Date }[]>`
      SELECT refreshed_at FROM "explore_item_stats" LIMIT 1
    `;

    if (row && Date.now() - row.refreshed_at.getTime() < EXPLORE_STATS_MAX_AGE_MS) return;
  } catch (error) {
    console.error("Leitura dos números do Explorar falhou:", error);
    return;
  }

  await refreshExploreStats();
}

/* Fora de uma requisição (sem `after`), roda solto. */
function schedule(task: () => Promise<void>) {
  try {
    after(task);
  } catch {
    void task();
  }
}

export function scheduleExploreStatsRefresh() {
  schedule(refreshExploreStats);
}

export function scheduleExploreStatsRefreshIfStale() {
  schedule(refreshIfStale);
}
