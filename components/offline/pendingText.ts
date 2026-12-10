import type { PendingBook } from "@/lib/offline/queue";

/* O que mudou no livro: "Página 27 de 618 · 2 mudanças em marcadores". */
export function describePending({ progress, bookmarkChanges }: PendingBook) {
  const parts: string[] = [];

  if (progress) {
    parts.push(`Página ${progress.currentPosition + 1} de ${progress.totalPositions}`);
  }

  if (bookmarkChanges > 0) {
    parts.push(
      bookmarkChanges === 1 ? "1 mudança em marcadores" : `${bookmarkChanges} mudanças em marcadores`,
    );
  }

  return parts.join(" · ");
}
