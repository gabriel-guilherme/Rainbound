import BookSpine from "@/components/books/BookSpine";
import type { ContentType, ReadingStatus } from "@rainbound/db/enums";
import { getSpineLook, getSpineLookForBook, type SpineBook } from "@rainbound/core/books/spine";

type ShelfPreviewProps = {
  draft: {
    title: string;
    creator: string;
    type: ContentType;
    status: ReadingStatus;
    pageCount: number | null;
  };
  neighbors: SpineBook[];
};

/*
 * Prévia do cadastro: a prateleira com o livro novo no meio, entre os
 * livros que a pessoa já tem. A lombada muda enquanto a ficha é
 * preenchida (título, tipo, páginas e status).
 */
export default function ShelfPreview({ draft, neighbors }: ShelfPreviewProps) {
  const half = Math.ceil(neighbors.length / 2);
  const left = neighbors.slice(0, half);
  const right = neighbors.slice(half);

  return (
    <div aria-hidden="true" className="mt-4 flex flex-col gap-2">
      <p className="text-xs uppercase tracking-widest text-contrast/55">Na estante</p>

      <div className="shelf-plank flex items-end justify-center gap-1 overflow-hidden px-3 pt-10">
        {left.map((book) => (
          <Neighbor key={book.id} book={book} />
        ))}

        <span className="relative mx-3 flex flex-none">
          <span className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.2em] text-danger">
            Novo
          </span>

          <span className="outline-2 outline-offset-4 outline-danger">
            <BookSpine
              book={{
                title: draft.title || "Sem título",
                creator: draft.creator || null,
                status: draft.status,
                percentage: 0,
              }}
              look={getSpineLook(draft.title || "rascunho", draft.type, draft.pageCount)}
            />
          </span>
        </span>

        {right.map((book) => (
          <Neighbor key={book.id} book={book} />
        ))}
      </div>
    </div>
  );
}

function Neighbor({ book }: { book: SpineBook }) {
  return (
    <span className="flex flex-none opacity-40">
      <BookSpine book={book} look={getSpineLookForBook(book)} />
    </span>
  );
}
