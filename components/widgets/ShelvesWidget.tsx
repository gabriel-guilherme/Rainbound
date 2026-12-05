import Link from "next/link";

import { buildLibraryHref } from "@/lib/books/library";
import { visibleBooks } from "@/lib/books/privacy";
import { spineBookInclude, toSpineBook, type SpineBook } from "@/lib/books/spine";
import { prisma } from "@/lib/services/prisma";
import { shelfTitleColor } from "@/lib/shelves/rules";

import BookQuickLink from "@/components/books/BookQuickLink";

import CoverThumb from "./parts/CoverThumb";
import SpineGroups from "./parts/SpineGroups";
import { HORIZONTAL_SCROLL, VERTICAL_SCROLL } from "./parts/scrollClasses";
import WidgetCard from "./WidgetCard";
import type { WidgetProps } from "./types";

/* Prateleiras carregadas (o resto aparece rolando). */
const MAX_SHELVES = 24;
/* Livros de cada prateleira que aparecem (os colocados por último). */
const BOOKS_PER_SHELF = 12;
const COVERS_PER_SHELF = 4;

type ShelfItem = {
  id: number;
  name: string;
  color: string;
  count: number;
  books: SpineBook[];
};

/*
 * "Prateleiras": as prateleiras da pessoa, na ordem dela, com quantos
 * livros cada uma tem e os últimos colocados. Duas versões (`look`):
 * - cover: o nome na cor da prateleira e algumas capas;
 * - spine: as lombadas de cada prateleira num pedaço de prateleira.
 * No perfil de outra pessoa, só os livros não privados (e as prateleiras
 * que ficam com algum); sem link para a estante.
 */
export default async function ShelvesWidget({ variant, look, owner, isOwner }: WidgetProps) {
  const visible = { book: visibleBooks(isOwner) };

  const rows = await prisma.shelf.findMany({
    where: { userId: owner.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
      _count: { select: { books: { where: visible } } },
      books: {
        where: visible,
        orderBy: { addedAt: "desc" },
        take: BOOKS_PER_SHELF,
        select: { book: { include: spineBookInclude } },
      },
    },
  });

  const shelves: ShelfItem[] = rows
    .filter((row) => row._count.books > 0)
    .slice(0, MAX_SHELVES)
    .map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      count: row._count.books,
      books: row.books.map(({ book }) => toSpineBook(book)),
    }));

  const shelfHref = (id: number) => (isOwner ? buildLibraryHref({ prateleira: id }) : null);

  return (
    <WidgetCard title="Prateleiras" action={isOwner ? { href: "/library", label: "Ver estante" } : undefined}>
      {shelves.length === 0 ? (
        <p className="text-sm text-contrast/60">
          {isOwner ? "Nenhuma prateleira com livros ainda. Crie uma na estante." : "Nenhuma prateleira com livros."}
        </p>
      ) : look === "spine" ? (
        <SpineGroups
          isOwner={isOwner}
          layout={variant === "wide" ? "row" : "stack"}
          groups={shelves.map((shelf) => ({
            key: String(shelf.id),
            label: shelf.name,
            detail: countLabel(shelf.count),
            color: shelfTitleColor(shelf.color),
            href: shelfHref(shelf.id),
            books: shelf.books,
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
          {shelves.map((shelf) => (
            <li
              key={shelf.id}
              className={`flex flex-col gap-2.5 border-l-4 bg-darkest/40 p-3 ${variant === "wide" ? "w-60 shrink-0" : ""}`}
              style={{ borderColor: shelf.color }}
            >
              <div className="flex items-baseline justify-between gap-3">
                {shelfHref(shelf.id) ? (
                  <Link href={shelfHref(shelf.id)!} className="min-w-0 truncate font-medium hover:underline">
                    {shelf.name}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate font-medium">{shelf.name}</span>
                )}
                <span className="shrink-0 text-xs tabular-nums text-contrast/55">{countLabel(shelf.count)}</span>
              </div>

              <ul className="flex gap-1.5">
                {shelf.books.slice(0, COVERS_PER_SHELF).map((book) => (
                  <li key={book.id}>
                    <BookQuickLink bookId={book.id} isOwner={isOwner} aria-label={book.title} className="block transition-transform hover:-translate-y-0.5">
                      <CoverThumb coverUrl={book.coverUrl} width={variant === "wide" ? 44 : 40} />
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

function countLabel(count: number) {
  return `${count} ${count === 1 ? "livro" : "livros"}`;
}
