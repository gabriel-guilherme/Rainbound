import Link from "next/link";

import BookQuickLink from "@/components/books/BookQuickLink";
import Avatar from "@/components/profile/Avatar";

import CoverThumb from "./parts/CoverThumb";
import SpineGroups from "./parts/SpineGroups";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { loadFriendsReadingData } from "@rainbound/core/widgets/friends";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";

/*
 * "Quem você segue lendo": o que cada pessoa seguida está lendo agora,
 * de quem mexeu por último. Só perfis públicos de contas aprovadas e
 * livros não privados (as mesmas regras do perfil para quem visita).
 * Só para o dono: fica fora do catálogo do perfil. Duas versões (`look`):
 * capas ao lado do avatar, ou as lombadas de cada pessoa.
 */
export default async function FriendsReading({ variant, look, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const { people } = await loadWidgetData<typeof loadFriendsReadingData>("friends", { variant, look, owner, isOwner });

  return (
    <WidgetCard title="Quem você segue lendo" action={{ href: "/pessoas", label: "Pessoas" }}>
      {people.length === 0 ? (
        <p className="text-sm text-contrast/60">Ninguém que você segue está lendo algo agora (ou os perfis são privados).</p>
      ) : look === "spine" ? (
        <SpineGroups
          isOwner={false}
          layout={variant === "wide" ? "row" : "stack"}
          groups={people.map((person) => ({
            key: person.id,
            label: person.name,
            detail: `@${person.username}`,
            href: `/u/${person.username}`,
            books: person.books,
          }))}
        />
      ) : (
        <ul
          className={
            variant === "wide"
              ? `${HORIZONTAL_SCROLL} gap-3`
              : `${VERTICAL_SCROLL} flex flex-col gap-2`
          }
        >
          {people.map((person) => (
            <li key={person.id} className={`flex flex-col gap-2.5 bg-darkest/40 p-3 ${variant === "wide" ? "w-64 shrink-0" : ""}`}>
              <Link href={`/u/${person.username}`} className="group flex min-w-0 items-center gap-2.5">
                <Avatar avatar={person.avatar} size={32} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium group-hover:text-danger">{person.name}</span>
                  <span className="block truncate text-xs text-contrast/55">@{person.username}</span>
                </span>
              </Link>

              <ul className="flex flex-col gap-1.5">
                {person.books.map((book) => (
                  <li key={book.id}>
                    <BookQuickLink
                      bookId={book.id}
                      isOwner={false}
                      className="group grid w-full grid-cols-[28px_minmax(0,1fr)] items-center gap-2.5"
                    >
                      <CoverThumb coverUrl={book.coverUrl} width={28} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm group-hover:text-danger">{book.title}</span>
                        <span aria-hidden="true" className="mt-1 block h-0.5 bg-contrast/15">
                          <span className="block h-full bg-danger bar-grow" style={{ width: `${Math.round(book.percentage)}%` }} />
                        </span>
                      </span>
                    </BookQuickLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
