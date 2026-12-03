/*
 * Tipos e textos da atividade recente, sem nada de servidor: usados também
 * por componentes que rodam no navegador (aba Atividade de /pessoas).
 * A montagem dos eventos fica em activity.ts.
 */

type EventBase = { userId: string; at: Date };

/* Série de um volume na atividade; `workSeriesId` leva quem não é dono ao Explorar. */
export type ActivitySeries = { id: number; name: string; workSeriesId: number | null };

export type ActivityEvent =
  | (EventBase & {
      kind: "started";
      bookId: number;
      title: string;
      coverUrl: string | null;
      series: ActivitySeries | null;
      volumeNumber: number | null;
    })
  | (EventBase & {
      kind: "finished";
      bookId: number;
      title: string;
      coverUrl: string | null;
      rating: number | null;
      series: ActivitySeries | null;
      volumeNumber: number | null;
      /* Este foi o volume que fechou a série (todos lidos, total conhecido). */
      completesSeries: boolean;
    })
  /*
   * Vários volumes da mesma série começados ou terminados juntos (até 24 h
   * entre eles; cadastro em lote, maratona): um item só. `at` é o mais
   * novo; `firstAt`, o mais antigo (a paginação continua dele).
   */
  | (EventBase & {
      kind: "volumes";
      verb: "started" | "finished";
      series: ActivitySeries;
      count: number;
      /* Menor e maior número entre os volumes (null se nenhum tem número). */
      range: [number, number] | null;
      covers: { bookId: number; coverUrl: string | null }[];
      completesSeries: boolean;
      firstAt: Date;
    })
  | (EventBase & { kind: "streak"; days: number });

export function activityOldestAt(event: ActivityEvent) {
  return event.kind === "volumes" ? event.firstAt : event.at;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const shortDateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/* "hoje", "ontem", "há 3 dias", "há 2 semanas" ou a data. */
export function formatActivityWhen(at: Date, now: number) {
  const days = Math.floor((now - at.getTime()) / DAY_MS);

  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;
  if (days < 35) {
    const weeks = Math.floor(days / 7);

    return `há ${weeks} ${weeks === 1 ? "semana" : "semanas"}`;
  }

  return shortDateFormatter.format(at);
}
