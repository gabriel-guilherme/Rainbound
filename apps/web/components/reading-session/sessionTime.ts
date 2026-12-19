export { formatDuration, getElapsedMs, getRemainingMs, isSessionActive } from "@rainbound/core/streak/session";

/*
 * Tempos da sessão: os cálculos ficam no core (core/streak/session.ts,
 * compartilhado com o app); aqui só a hora do relógio.
 */

const timeFormat = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});

/* "21:40". */
export function formatClock(time: number) {
  return timeFormat.format(time);
}
