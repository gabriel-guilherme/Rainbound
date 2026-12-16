"use client";

import { BookCheck, BookOpen, Droplet, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { toggleLike } from "@/app/people/actions";
import BookQuickLink from "@/components/books/BookQuickLink";
import { formatCreators } from "@rainbound/core/books/creators";
import type { Avatar as AvatarData } from "@rainbound/core/profile/avatar";
import {
  activityKey,
  activitySeriesHref,
  formatActivityWhen,
  type ActivityBookDetail,
  type ActivityCommentView,
  type ActivityEvent,
  type ActivitySocial,
} from "@rainbound/core/reading/activityFormat";

import ActivityComments from "./ActivityComments";
import ActivityDetailCover from "./ActivityDetailCover";
import ActivityFacts from "./ActivityFacts";
import ActivityVolumeGrid from "./ActivityVolumeGrid";
import Avatar from "./Avatar";
import LikeButton from "./LikeButton";

type ActivityDetailProps = {
  event: ActivityEvent;
  isMine: boolean;
  person: { name: string; username: string; avatar: AvatarData };
  books: ActivityBookDetail[];
  now: number;
  social: ActivitySocial;
  /* A conversa inteira (listActivityComments). */
  comments: ActivityCommentView[];
};

const VERB = { started: "começou", finished: "terminou", streak: "chegou a" } as const;
const ICON = { started: BookOpen, finished: BookCheck, streak: Droplet };

/*
 * Página de uma atividade (/atividade/[chave]), com a conversa no centro:
 * no computador, a atividade fica numa coluna lateral que acompanha a
 * rolagem (ActivityDetailCover; quem fez, o quê e quando; ActivityFacts;
 * os volumes do grupo em ActivityVolumeGrid) e a conversa inteira ocupa a
 * coluna principal, com o campo para escrever em cima. No celular, a
 * atividade vem antes.
 */
export default function ActivityDetail({ event, isMine, person, books, now, social, comments }: ActivityDetailProps) {
  const key = activityKey(event);
  const verb = event.kind === "volumes" ? event.verb : event.kind;
  const Icon = ICON[verb];
  const [commentCount, setCommentCount] = useState(social.comments);
  const [book] = books;
  const groupSeriesHref = event.kind === "volumes" ? activitySeriesHref(event.series, isMine) : null;

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14 xl:gap-20">
      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-28 lg:self-start">
        <div className="flex items-start gap-5 lg:flex-col">
          <div className="w-28 shrink-0 sm:w-36 lg:w-52">
            <ActivityDetailCover event={event} isMine={isMine} />
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-contrast/75">
              <Link href={`/u/${person.username}`} aria-label={`Perfil de ${person.name}`} className="shrink-0">
                <Avatar avatar={person.avatar} size={32} />
              </Link>
              <span>
                {isMine ? (
                  "Você"
                ) : (
                  <Link href={`/u/${person.username}`} className="font-semibold text-contrast hover:text-danger">
                    {person.name}
                  </Link>
                )}{" "}
                {VERB[verb]}
              </span>
              <span className="inline-flex items-center gap-1 text-contrast/60">
                <Icon size={13} aria-hidden="true" />
                {formatActivityWhen(event.at, now)}
              </span>
            </p>

            <h1 className="title-shelf break-words text-4xl text-contrast sm:text-5xl">
              {event.kind === "streak" ? (
                `${event.days} dias seguidos`
              ) : event.kind === "volumes" ? (
                <>
                  {event.count} volumes de{" "}
                  {groupSeriesHref ? (
                    <Link href={groupSeriesHref} className="hover:text-danger">
                      {event.series.name}
                    </Link>
                  ) : (
                    event.series.name
                  )}
                </>
              ) : (
                event.title
              )}
            </h1>

            {event.kind === "streak" ? (
              <p className="text-sm text-contrast/75">lendo todos os dias para cumprir a meta.</p>
            ) : (
              book?.creator && <p className="text-base text-contrast/80">{formatCreators(book.creator)}</p>
            )}
          </div>
        </div>

        <ActivityFacts event={event} book={book} isMine={isMine} />

        {event.kind === "volumes" && books.length > 0 && <ActivityVolumeGrid volumes={books} isMine={isMine} />}

        <div className="flex flex-wrap items-center gap-3">
          <LikeButton toggle={() => toggleLike(key)} initial={social} canLike={!isMine} size="lg" />
          {(event.kind === "started" || event.kind === "finished") && (
            <BookQuickLink
              bookId={event.bookId}
              isOwner={isMine}
              className="text-sm text-contrast/70 underline-offset-4 hover:text-danger hover:underline"
            >
              Ver o livro
            </BookQuickLink>
          )}
        </div>
      </aside>

      <section id="conversa" aria-labelledby="conversa-titulo" className="flex min-w-0 scroll-mt-32 flex-col gap-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-contrast/10 pb-4">
          <h2 id="conversa-titulo" className="title-shelf text-5xl text-contrast sm:text-6xl">
            Conversa
          </h2>
          <span className="inline-flex items-center gap-1.5 text-sm text-contrast/60 tabular-nums">
            <MessageCircle size={15} aria-hidden="true" />
            {commentCount === 0 ? "nenhum comentário" : commentCount === 1 ? "1 comentário" : `${commentCount} comentários`}
          </span>
        </div>

        <ActivityComments
          activityKey={key}
          now={now}
          initial={comments}
          total={commentCount}
          complete
          variant="page"
          canPost
          onCountChange={(delta) => setCommentCount((count) => Math.max(0, count + delta))}
        />
      </section>
    </div>
  );
}
