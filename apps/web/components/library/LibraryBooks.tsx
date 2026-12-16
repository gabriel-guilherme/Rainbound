import type { CSSProperties } from "react";

import BookPoster from "@/components/books/BookPoster";
import Bookcase from "@/components/books/Bookcase";
import type { Book, ReadingProgress } from "@rainbound/db/client";
import type { LibraryView } from "@rainbound/core/books/library";
import { toSpineBook } from "@rainbound/core/books/spine";
import type { ShelfSummary } from "@rainbound/core/shelves/rules";

/* Uma página da estante: lombadas na estante ou grade de capas (que entram em sequência, .shelf-item-in). */
export default function LibraryBooks({
  books,
  view,
  page,
  shelvesByBook,
}: {
  books: (Book & { progress: ReadingProgress | null })[];
  view: LibraryView;
  page: number;
  shelvesByBook: Record<number, ShelfSummary[]>;
}) {
  if (view === "spines") {
    return (
      <Bookcase key={page} books={books.map(toSpineBook)} shelvesByBook={shelvesByBook} />
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:grid-cols-6">
      {books.map((book, index) => (
        <li key={book.id} className="shelf-item-in" style={{ "--i": Math.min(index, 24) } as CSSProperties}>
          <BookPoster {...book} />
        </li>
      ))}
    </ul>
  );
}
