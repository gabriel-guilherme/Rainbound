import { getReadPages } from "@rainbound/core/reading/pages";

import type { ContinueBook } from "./queries";

/* "Boa tarde" e "sexta-feira, 18 de dezembro" (como o Hero do site). */
export function describeNow(now = new Date()) {
  const hour = now.getHours();
  const greeting = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
  const date = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(now);

  return { greeting, date };
}

/* "Página 12 de 300 · 4%", "37% lido" ou "Ainda não começou" (como o Hero do site). */
export function describeProgress(book: ContinueBook) {
  const progress = book.progress;

  if (!progress || progress.percentage <= 0) return "Ainda não começou";

  const percentage = `${Math.round(progress.percentage)}%`;
  const pages =
    getReadPages(progress) ??
    (book.filePath && progress.totalPositions ? { current: progress.currentPosition + 1, total: progress.totalPositions } : null);

  return pages ? `Página ${pages.current} de ${pages.total} · ${percentage}` : `${percentage} lido`;
}
