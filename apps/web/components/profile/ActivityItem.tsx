"use client";

import { BookCheck, BookOpen, Droplet, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";

import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import {
  activityHref,
  activityKey,
  activitySeriesHref,
  formatActivityWhen,
  NO_SOCIAL,
  type ActivityEvent,
  type ActivitySeries,
  type ActivitySocial,
} from "@rainbound/core/reading/activityFormat";
import type { Avatar as AvatarData } from "@rainbound/core/profile/avatar";
import { formatVolumeNumber } from "@rainbound/core/series/rules";

import BookQuickLink from "@/components/books/BookQuickLink";

import { toggleLike } from "@/app/people/actions";

import ActivityComments from "./ActivityComments";
import Avatar from "./Avatar";
import LikeButton from "./LikeButton";

type ActivityItemProps = {
  event: ActivityEvent;
  isMine: boolean;
  person?: { name: string; username: string; avatar: AvatarData };
  now: number;

  social?: ActivitySocial;
  canInteract?: boolean;
  /*
   * Margem lateral do item, igual à de quem o contém e com sinal trocado
   * ("-mx-5 px-5"), para o fundo do hover ir até a borda.
   */
  bleedClass?: string;
};

const socialButtonClass =
  "inline-flex min-h-7 cursor-pointer items-center gap-1 px-1 tabular-nums transition-colors disabled:cursor-default";

type Verb = "started" | "finished" | "streak";

const ICON = { started: BookOpen, finished: BookCheck, streak: Droplet };

const VERB = {
  started: ["começou", "Começou"],
  finished: ["terminou", "Terminou"],
  streak: ["chegou a", "Chegou a"],
} as const;

const coverClass = "relative block aspect-[7/10] w-8 shrink-0";

function SeriesName({ series, isMine }: { series: ActivitySeries; isMine: boolean }) {
  const href = activitySeriesHref(series, isMine);

  return href ? (
    <Link href={href} className="font-semibold hover:text-danger">
      {series.name}
    </Link>
  ) : (
    <strong>{series.name}</strong>
  );
}

/* "vol. 3", "vol. 1–4" (ou nada sem números). */
function volumeText(range: [number, number] | null) {
  if (!range) return "";

  const [from, to] = range;

  return from === to
    ? ` (vol. ${formatVolumeNumber(from)})`
    : ` (vol. ${formatVolumeNumber(from)}–${formatVolumeNumber(to)})`;
}

/*
 * Uma linha de atividade: quem, o quê, o livro e quando. Título e capa
 * abrem a janela rápida do livro (com as ações só para o dono). Volumes
 * de série mostram a série; vários juntos viram "terminou 4 volumes de
 * Série", com as capas empilhadas, e o que fecha a série diz isso.
 */
export default function ActivityItem({
  event,
  isMine,
  person,
  now,
  social = NO_SOCIAL,
  canInteract = false,
  bleedClass = "-mx-2 px-2",
}: ActivityItemProps) {
  const verb: Verb = event.kind === "volumes" ? event.verb : event.kind;
  const Icon = ICON[verb];
  const key = activityKey(event);

  const [comments, setComments] = useState(social.comments);
  /* Com comentários, a conversa já vem aberta. */
  const [isOpen, setIsOpen] = useState(social.comments > 0);
  const router = useRouter();
  const href = activityHref(key);

  function handleItemClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;

    if (!event.currentTarget.contains(target) || window.getSelection()?.toString()) return;
    if (target.closest("a, button, input, textarea, label, form, dialog")) return;

    if (event.metaKey || event.ctrlKey) window.open(href, "_blank");
    else router.push(href);
  }

  const subject = isMine ? (
    <>Você {VERB[verb][0]}</>
  ) : person ? (
    <>
      <Link href={`/u/${person.username}`} className="font-semibold hover:text-danger">
        {person.name}
      </Link>{" "}
      {VERB[verb][0]}
    </>
  ) : (
    <>{VERB[verb][1]}</>
  );

  const completed =
    (event.kind === "finished" || event.kind === "volumes") && event.completesSeries ? (
      <span className="text-interaction"> · completou a série</span>
    ) : null;

  let what: ReactNode;
  let thumb: ReactNode;
  /* Série do volume sozinho, na linha de baixo (com o número). */
  let seriesNote: ReactNode = null;

  if (event.kind === "streak") {
    what = (
      <>
        <strong>{event.days} dias seguidos</strong> lendo
      </>
    );
    thumb = (
      <span aria-hidden="true" className={`${coverClass} flex items-center justify-center bg-interaction/15 text-interaction`}>
        <Droplet size={16} fill="currentColor" strokeWidth={1.5} />
      </span>
    );
  } else if (event.kind === "volumes") {
    what = (
      <>
        <strong>{event.count} volumes</strong> de <SeriesName series={event.series} isMine={isMine} />
        <span className="text-contrast/70">{volumeText(event.range)}</span>
        {completed}
      </>
    );

    const href = activitySeriesHref(event.series, isMine);
    const stack = (
      <>
        {event.covers.slice(0, 2).reverse().map((cover, index, list) => (
          <span
            key={cover.bookId}
            className={`absolute inset-y-0 w-8 shadow-[2px_0_4px_rgb(0_0_0/0.5)] ${index === list.length - 1 ? "left-0" : "left-2"}`}
          >
            <Image src={cover.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="32px" className="object-cover" />
          </span>
        ))}
        <span className="absolute -bottom-1 -right-1 bg-darkest px-1 text-[0.65rem] font-semibold leading-tight text-contrast">
          {event.count}
        </span>
      </>
    );
    const stackClass = "relative block aspect-[7/10] w-10 shrink-0 transition-transform hover:-translate-y-0.5";

    thumb = href ? (
      <Link href={href} aria-label={`Ver a série ${event.series.name}`} className={stackClass}>
        {stack}
      </Link>
    ) : (
      <span aria-hidden="true" className={stackClass}>
        {stack}
      </span>
    );
  } else {
    what = (
      <>
        <BookQuickLink bookId={event.bookId} isOwner={isMine} className="font-semibold hover:text-danger">
          {event.title}
        </BookQuickLink>
        {event.kind === "finished" && event.rating ? (
          <span className="text-contrast/70"> · ★ {event.rating}</span>
        ) : null}
        {completed}
      </>
    );
    thumb = (
      <BookQuickLink
        bookId={event.bookId}
        isOwner={isMine}
        aria-label={`Detalhes de ${event.title}`}
        className={`${coverClass} transition-transform hover:-translate-y-0.5`}
      >
        <Image src={event.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="32px" className="object-cover" />
      </BookQuickLink>
    );

    if (event.series) {
      seriesNote = (
        <>
          {" · "}
          <SeriesName series={event.series} isMine={isMine} />
          {event.volumeNumber !== null && `, vol. ${formatVolumeNumber(event.volumeNumber)}`}
        </>
      );
    }
  }

  /* Na própria atividade, a curtida é só o número (ninguém curte a si mesmo). */
  const likeControl = (
    <LikeButton toggle={() => toggleLike(key)} initial={social} canLike={canInteract && !isMine} />
  );

  const commentControl = canInteract ? (
    <button
      type="button"
      onClick={() => setIsOpen((open) => !open)}
      aria-expanded={isOpen}
      aria-label={comments > 0 ? `${comments} comentários` : "Comentar"}
      className={`${socialButtonClass} ${isOpen ? "text-contrast" : "hover:text-contrast"}`}
    >
      <MessageCircle size={13} aria-hidden="true" />
      {comments > 0 ? comments : "Comentar"}
    </button>
  ) : null;

  return (
    <div
      onClick={handleItemClick}
      className={`${bleedClass} flex cursor-pointer flex-col gap-3 py-3.5 transition-colors hover:bg-contrast/5`}
    >
      <div className="flex items-center gap-3">
        {person ? (
          <Link href={`/u/${person.username}`} aria-label={`Perfil de ${person.name}`} className="shrink-0">
            <Avatar avatar={person.avatar} size={40} />
          </Link>
        ) : (
          thumb
        )}

        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">
            {subject} {what}
          </p>
          <div className="flex min-w-0 items-center gap-x-2 text-xs text-contrast/60">
            <p className="flex min-w-0 items-center gap-1">
              <Icon size={12} aria-hidden="true" className="shrink-0" />
              <span className="truncate">
                <Link href={href} className="underline-offset-2 hover:text-contrast hover:underline">
                  {formatActivityWhen(event.at, now)}
                </Link>
                {seriesNote}
              </span>
            </p>
            {likeControl}
            {commentControl}
          </div>
        </div>

        {person && thumb}
      </div>

      {/* A conversa ocupa a linha toda, a partir da borda do item. */}
      {isOpen && (
        <ActivityComments
          activityKey={key}
          now={now}
          initial={social.preview}
          total={comments}
          canPost={canInteract}
          onCountChange={(delta) => setComments((count) => Math.max(0, count + delta))}
        />
      )}
    </div>
  );
}
