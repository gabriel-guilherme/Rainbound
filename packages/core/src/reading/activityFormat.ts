/*
 * Tipos e textos da atividade recente, sem nada de servidor: usados também
 * por componentes que rodam no navegador (aba Atividade de /pessoas).
 * A montagem dos eventos fica em activity.ts.
 */

import type { ContentType } from "@rainbound/db/enums";

import type { Avatar } from "../profile/avatar";
import { seriesHref } from "../works/rules";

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
      /* Volume mais antigo do grupo: a chave do item (activityKey) sai dele. */
      oldestBookId: number;
    })
  | (EventBase & { kind: "streak"; days: number });

/*
 * Chave de uma atividade, para curtidas e comentários (ActivityLike,
 * ActivityComment): "started:12", "finished:12" ou "streak:<usuário>:<dia>".
 * Um grupo de volumes usa a do volume mais antigo, então o que foi
 * curtido num volume sozinho continua quando outros se juntam a ele.
 */
export function activityKey(event: ActivityEvent) {
  switch (event.kind) {
    case "started":
    case "finished":
      return `${event.kind}:${event.bookId}`;
    case "volumes":
      return `${event.verb}:${event.oldestBookId}`;
    case "streak":
      return `streak:${event.userId}:${event.at.toISOString().slice(0, 10)}`;
  }
}

export type ParsedActivityKey =
  | { kind: "started" | "finished"; bookId: number }
  | { kind: "streak"; userId: string; date: string };

/* Confere uma chave vinda do navegador; inválida devolve null. */
export function parseActivityKey(value: unknown): ParsedActivityKey | null {
  if (typeof value !== "string" || value.length > 120) return null;

  const book = /^(started|finished):(\d{1,10})$/.exec(value);

  if (book) {
    const bookId = Number(book[2]);

    return bookId > 0 && bookId <= 2_147_483_647
      ? { kind: book[1] as "started" | "finished", bookId }
      : null;
  }

  const streak = /^streak:([A-Za-z0-9_-]{1,64}):(\d{4}-\d{2}-\d{2})$/.exec(value);

  return streak ? { kind: "streak", userId: streak[1], date: streak[2] } : null;
}

/* Curtidas e comentários de uma atividade, para quem vê. */
export type ActivitySocial = {
  likes: number;
  liked: boolean;
  comments: number;
  /* Os mais recentes (até COMMENT_PREVIEW), já abertos embaixo do item. */
  preview: ActivityCommentView[];
};

export const NO_SOCIAL: ActivitySocial = { likes: 0, liked: false, comments: 0, preview: [] };

export const COMMENT_PREVIEW = 3;

export const MAX_COMMENT_LENGTH = 500;

export type ActivityCommentView = {
  id: number;
  body: string;
  createdAt: Date;
  author: { name: string; username: string; avatar: Avatar };
  /* Quem escreveu ou o dono da atividade. */
  canDelete: boolean;
  likes: number;
  liked: boolean;
  canLike: boolean;
  /* Comentário de cima (resposta) ou null. */
  parentId: number | null;
  replies: ActivityCommentView[];
  replyCount: number;
};

/*
 * Livro de uma atividade na página dela (getActivityBooks): o livro, ou
 * os volumes de um grupo. Datas já em texto, no fuso de quem vê.
 */
export type ActivityBookDetail = {
  id: number;
  title: string;
  creator: string | null;
  type: ContentType;
  pageCount: number | null;
  coverUrl: string | null;
  rating: number | null;
  volumeNumber: number | null;
  startedOn: string | null;
  finishedOn: string | null;
  workId: number | null;
};

/*
 * Para onde a série de uma atividade leva: a página dela na estante, para
 * o dono; a do Explorar, para os outros (se ligada a uma série
 * compartilhada; senão, null).
 */
export function activitySeriesHref(series: ActivitySeries, isMine: boolean) {
  if (isMine) return `/library/series/${series.id}`;

  return series.workSeriesId ? seriesHref(series.workSeriesId) : null;
}

export function activityHref(key: string) {
  return `/atividade/${encodeURIComponent(key)}`;
}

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

/* Janela da atividade: até quantos dias para trás ela mostra. */
export const ACTIVITY_WINDOW_DAYS = 120;
