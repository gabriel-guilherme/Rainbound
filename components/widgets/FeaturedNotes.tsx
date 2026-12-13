import { FEATURED_NOTES_ORDER, MAX_FEATURED_NOTES } from "@/lib/books/featuredNotes";
import { visibleBooks } from "@/lib/books/privacy";
import { getSpineLookForBook, spineBookInclude, toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";

import BookQuickLink from "@/components/books/BookQuickLink";

import FeaturedNotesArrangeButton from "./FeaturedNotesArrangeButton";
import CoverThumb from "./parts/CoverThumb";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/*
 * "Anotações em destaque" (regras em lib/books/featuredNotes.ts): clicar
 * abre a janela rápida do livro. Duas versões (`look`), como as Notas
 * recentes: capa pequena ao lado ou faixa na cor da lombada.
 */
export default async function FeaturedNotes({ variant, look, owner, isOwner }: WidgetProps) {
  const rows = await prisma.bookNote.findMany({
    where: {
      featuredPosition: { not: null },
      book: { userId: owner.id, ...visibleBooks(isOwner) },
    },
    orderBy: FEATURED_NOTES_ORDER,
    take: MAX_FEATURED_NOTES,
    select: { id: true, text: true, location: true, book: { include: spineBookInclude } },
  });

  const notes = rows.map((row) => ({ ...row, book: toSpineBook(row.book) }));

  return (
    <WidgetCard
      title="Anotações em destaque"
      headerButton={
        isOwner && notes.length > 0 ? (
          <FeaturedNotesArrangeButton
            items={notes.map((note) => ({
              id: note.id,
              text: note.text,
              location: note.location,
              bookTitle: note.book.title,
              coverUrl: note.book.coverUrl,
            }))}
          />
        ) : undefined
      }
    >
      {notes.length === 0 ? (
        <p className="text-sm text-contrast/60">
          {isOwner
            ? "Escolha as anotações que quer mostrar: na aba Notas de um livro, toque em “Destacar no perfil”."
            : "Nenhuma anotação em destaque."}
        </p>
      ) : (
        <ul className={variant === "wide" ? `${HORIZONTAL_SCROLL} gap-3` : `${VERTICAL_SCROLL} flex flex-col gap-2`}>
          {notes.map((note) => (
            <li key={note.id} className={variant === "wide" ? "w-72 shrink-0" : ""}>
              <BookQuickLink
                bookId={note.book.id}
                isOwner={isOwner}
                className="group flex h-full w-full gap-3 bg-darkest/40 p-3 text-left transition-colors hover:bg-secondary"
              >
                {look === "spine" ? (
                  <span
                    aria-hidden="true"
                    className="w-2.5 shrink-0"
                    style={{ background: getSpineLookForBook(note.book).background }}
                  />
                ) : (
                  <CoverThumb coverUrl={note.book.coverUrl} width={40} className="self-start" />
                )}

                <span className="flex min-w-0 flex-col gap-1.5">
                  <span className="line-clamp-4 whitespace-pre-line font-reading text-[15px] italic leading-snug text-contrast/90">
                    “{note.text}”
                  </span>
                  <span className="mt-auto truncate text-xs text-contrast/55">
                    <span className="font-medium text-contrast/80 group-hover:text-danger">{note.book.title}</span>
                    {note.location && ` · ${note.location}`}
                  </span>
                </span>
              </BookQuickLink>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  );
}
