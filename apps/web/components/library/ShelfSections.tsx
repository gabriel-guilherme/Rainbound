import { Plus } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

import BookPoster from "@/components/books/BookPoster";
import Bookcase from "@/components/books/Bookcase";
import ShelfArticle from "@/components/library/ShelfArticle";
import ShelfControls from "@/components/library/ShelfControls";
import SelectableItem from "@/components/library/selection/SelectableItem";
import ShelfSelectCheck from "@/components/library/selection/ShelfSelectCheck";
import ShelfDialogButton from "@/components/shelves/ShelfDialogButton";
import type { LibraryView } from "@rainbound/core/books/library";
import { toSpineBook } from "@rainbound/core/books/spine";
import type { ShelfGroup } from "@rainbound/core/shelves/groups";
import { shelfTitleColor, type ShelfSummary } from "@rainbound/core/shelves/rules";

type ShelfSectionsProps = {
  /* Prateleiras que aparecem, na ordem da arrumação. */
  groups: ShelfGroup[];
  order: string[];
  collapsed: string[];
  /* A pessoa ainda não criou nenhuma prateleira. */
  view: LibraryView;
  shelvesByBook: Record<number, ShelfSummary[]>;
};

/*
 * Visão por prateleiras da estante: as que a pessoa criou, na ordem que
 * ela escolher pelas setas do cabeçalho (que também minimizam cada uma).
 * Cada prateleira mostra uma tábua de lombadas (ou uma fileira de capas);
 * o nome abre a prateleira, paginada. O conteúdo vem mesmo minimizada,
 * para abrir na hora (ShelfArticle).
 */
export default function ShelfSections({
  groups,
  order,
  collapsed,
  view,
  shelvesByBook,
}: ShelfSectionsProps) {
  const shown = groups.map((group) => group.key);

  return (
    <section aria-label="Prateleiras" className="flex flex-col">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-contrast/15 pb-3">
        <h2 className="text-xs font-medium uppercase tracking-widest text-contrast/55">
          Prateleiras
        </h2>

        <ShelfDialogButton className="btn-shelf py-1.5 text-base text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10">
          <Plus size={16} aria-hidden="true" />
          <span className="max-sm:hidden">Nova prateleira</span>
          <span className="sm:hidden">Nova</span>
        </ShelfDialogButton>
      </div>

      {groups.map((group) => (
        <ShelfArticle
          key={group.key}
          collapsed={Boolean(group.collapsed)}
          header={
            <>
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
                <ShelfSelectCheck id={group.shelfId} name={group.name} />
                <h3
                  className="title-shelf min-w-0 max-w-full truncate text-[28px] sm:text-[34px]"
                  style={group.color ? { color: shelfTitleColor(group.color) } : undefined}
                  title={group.name}
                >
                  <Link href={group.href} className="transition-colors hover:text-danger">
                    {group.name}
                  </Link>
                </h3>

                <span className="text-sm tabular-nums text-contrast/50">
                  {group.total} {group.total === 1 ? "item" : "itens"}
                </span>

                {group.description && (
                  <span className="truncate text-sm text-contrast/60 max-sm:hidden">
                    {group.description}
                  </span>
                )}
              </div>

              <div data-tour="library-shelf" className="flex shrink-0 items-center gap-2">
                <ShelfControls
                  shelfKey={group.key}
                  name={group.name}
                  order={order}
                  shown={shown}
                  collapsed={collapsed}
                />
              </div>
            </>
          }
        >
          {group.emptyShelf ? (
            <div className="flex flex-wrap items-center gap-3 border-b-[12px] border-plank py-10 text-sm text-contrast/60">
              Nenhum livro aqui ainda.
              <ShelfDialogButton
                shelf={{ ...group.emptyShelf, bookIds: [] }}
                className="cursor-pointer text-interaction underline-offset-4 hover:underline"
              >
                Colocar livros
              </ShelfDialogButton>
            </div>
          ) : view === "spines" ? (
            <Bookcase
              books={group.books.map(toSpineBook)}
              remember={false}
              singleRow
              shelvesByBook={shelvesByBook}
            />
          ) : (
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8">
              {group.books.slice(0, 8).map((book, index) => (
                <li
                  key={book.id}
                  className={`shelf-item-in ${index >= 6 ? "max-2xl:hidden" : ""}`}
                  style={{ "--i": index } as CSSProperties}
                >
                  <SelectableItem id={book.id} label={book.title}>
                    <BookPoster {...book} />
                  </SelectableItem>
                </li>
              ))}
            </ul>
          )}
        </ShelfArticle>
      ))}
    </section>
  );
}
