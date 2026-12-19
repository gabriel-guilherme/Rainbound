import type { NotificationType } from "@rainbound/db/enums";

/*
 * Textos das notificações (servidor, site e app).
 */

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/* "agora", "há 12 min", "há 3 h", "ontem", "há 4 dias" ou a data. */
export function formatNotificationWhen(at: Date | string, now: number) {
  const time = new Date(at).getTime();
  const diff = Math.max(now - time, 0);

  if (diff < MINUTE_MS) return "agora";
  if (diff < HOUR_MS) return `há ${Math.floor(diff / MINUTE_MS)} min`;
  if (diff < DAY_MS) return `há ${Math.floor(diff / HOUR_MS)} h`;

  const days = Math.floor(diff / DAY_MS);

  if (days === 1) return "ontem";
  if (days < 7) return `há ${days} dias`;

  return dateFormatter.format(new Date(time));
}

/*
 * "Marina", "Marina e Caio", "Marina, Caio e mais 2". `names` são os
 * mostrados (os mais recentes); `total`, quantas pessoas há no grupo.
 */
export function formatActorNames(names: string[], total = names.length) {
  const others = total - names.length;

  if (names.length <= 1) return others > 0 ? `${names[0]} e mais ${others}` : (names[0] ?? "");
  if (others <= 0) return `${names[0]} e ${names[1]}`;

  return `${names[0]}, ${names[1]} e mais ${others}`;
}

/* A frase de uma linha de notificações (um grupo do mesmo tipo, dia e atividade). */
export function describeNotification(group: {
  type: NotificationType;
  total: number;
  actors: { name: string }[];
}) {
  const names = formatActorNames(
    group.actors.map((actor) => actor.name),
    group.total,
  );

  switch (group.type) {
    case "FOLLOW":
      return `${names} ${group.total === 1 ? "começou" : "começaram"} a seguir você`;
    case "LIKE":
      return `${names} ${group.total === 1 ? "curtiu" : "curtiram"} sua atividade`;
    case "COMMENT":
      return `${names} ${group.total === 1 ? "comentou" : "comentaram"} na sua atividade`;
    case "REPLY":
      return `${names} ${group.total === 1 ? "respondeu" : "responderam"} seu comentário`;
    case "COMMENT_LIKE":
      return `${names} ${group.total === 1 ? "curtiu" : "curtiram"} seu comentário`;
  }
}
