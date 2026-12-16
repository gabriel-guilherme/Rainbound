import { Droplet } from "lucide-react";
import Image from "next/image";

import BookQuickLink from "@/components/books/BookQuickLink";
import { DEFAULT_COVER } from "@rainbound/core/books/labels";
import type { ActivityEvent } from "@rainbound/core/reading/activityFormat";

/*
 * Capa da página da atividade (ActivityDetail): a do livro (abre a janela
 * rápida), até 3 capas em leque num grupo de volumes ou, num marco da
 * sequência, a gota com o número de dias.
 */
export default function ActivityDetailCover({ event, isMine }: { event: ActivityEvent; isMine: boolean }) {
  if (event.kind === "streak") {
    return (
      <div className="flex aspect-[7/10] w-full flex-col items-center justify-center gap-3 bg-interaction/15 text-interaction shadow-hard">
        <Droplet size={48} fill="currentColor" strokeWidth={1.25} aria-hidden="true" />
        <span className="title-shelf text-5xl leading-none">{event.days}</span>
        <span className="text-xs uppercase tracking-widest">dias lendo</span>
      </div>
    );
  }

  if (event.kind === "volumes") {
    const stack = event.covers.slice(0, 3).reverse();

    return (
      <div className="relative aspect-[7/10] w-full">
        {stack.map((item, index) => {
          const offset = stack.length - 1 - index;

          return (
            <span
              key={item.bookId}
              style={{ transform: `translate(${offset * 9}%, ${offset * -4}%) rotate(${offset * 3}deg)` }}
              className="absolute inset-0 shadow-hard"
            >
              <Image src={item.coverUrl ?? DEFAULT_COVER} alt="" fill sizes="18rem" className="object-cover" />
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <BookQuickLink
      bookId={event.bookId}
      isOwner={isMine}
      aria-label={`Detalhes de ${event.title}`}
      className="relative block aspect-[7/10] w-full shadow-hard transition-transform hover:-translate-y-1"
    >
      <Image src={event.coverUrl ?? DEFAULT_COVER} alt={`Capa de ${event.title}`} fill sizes="18rem" className="object-cover" />
    </BookQuickLink>
  );
}
