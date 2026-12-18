import type { ReadingStatus } from "@rainbound/db/enums";
import { statusLabel, statusOptions } from "@rainbound/core/books/labels";

/*
 * Cor de cada status (bolinha do selo, fitas, filtros). Classes do Tailwind,
 * então ficam no site; as cores em app/styles/theme.css (--color-status-*),
 * as mesmas das fitas das lombadas. O nome de cada status (statusLabel)
 * fica no core.
 */
export const statusColor: Record<ReadingStatus, string> = {
  WANT_TO_READ: "bg-status-want",
  READING: "bg-status-reading",
  READ: "bg-status-read",
  ABANDONED: "bg-status-abandoned",
};

/* Opções de status dos formulários do livro (ChoiceChips), com a bolinha da cor. */
export const statusChoices = statusOptions.map((value) => ({
  value,
  label: statusLabel[value],
  dot: statusColor[value],
}));
