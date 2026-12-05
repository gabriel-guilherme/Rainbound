import Link from "next/link";

import { getSpineLookForBook, spineBookInclude, toSpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";

import CoverThumb from "./parts/CoverThumb";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

/*
 * "Notas recentes": as últimas anotações (BookNote) com o livro, a página
 * e a data; clicar abre a aba Notas do livro. Notas são só do dono: fora
 * do catálogo do perfil (PROFILE_HIDDEN_WIDGETS) e, por garantia, nada
 * para quem não é o dono. Duas versões (`look`): capa pequena ao lado ou
 * uma faixa na cor da lombada do livro.
 */
export default async function RecentNotes({ variant, look, owner, isOwner }: WidgetProps) {
  if (!isOwner) return null;

  const rows = await prisma.bookNote.findMany({
    where: { book: { userId: owner.id } },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      text: true,
      location: true,
      createdAt: true,
      book: { include: spineBookInclude },
    },
  });

  const notes = rows.map((row) => ({ ...row, book: toSpineBook(row.book) }));

  return (
    <WidgetCard title="Notas recentes">
      {notes.length === 0 ? (
        <p className="text-sm text-contrast/60">Nenhuma nota ainda. Escreva na aba Notas de um livro.</p>
      ) : (
        <ul
          className={
            variant === "wide"
              ? `${HORIZONTAL_SCROLL} gap-3`
              : `${VERTICAL_SCROLL} flex flex-col gap-2`
          }
        >
          {notes.map((note) => {
            const spine = getSpineLookForBook(note.book);

            return (
              <li key={note.id} className={variant === "wide" ? "w-72 shrink-0" : ""}>
                <Link
                  href={`/library/${note.book.id}?aba=notas`}
                  className="group flex h-full gap-3 bg-darkest/40 p-3 transition-colors hover:bg-secondary"
                >
                  {look === "spine" ? (
                    <span aria-hidden="true" className="w-2.5 shrink-0" style={{ background: spine.background }} />
                  ) : (
                    <CoverThumb coverUrl={note.book.coverUrl} width={40} className="self-start" />
                  )}

                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className="line-clamp-3 font-reading text-[15px] italic leading-snug text-contrast/90">
                      “{note.text}”
                    </span>
                    <span className="mt-auto truncate text-xs text-contrast/55">
                      <span className="font-medium text-contrast/80 group-hover:text-danger">{note.book.title}</span>
                      {note.location && ` · ${note.location}`}
                      {" · "}
                      <time dateTime={note.createdAt.toISOString()}>{dateFormatter.format(note.createdAt)}</time>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
