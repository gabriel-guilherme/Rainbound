import BookPoster from "@/components/books/BookPoster";
import Bookcase from "@/components/books/Bookcase";
import type { Book, ReadingProgress } from "@/generated/prisma/client";
import type { LibraryView } from "@/lib/books/library";
import { toSpineBook } from "@/lib/books/spine";
import type { ShelfSummary } from "@/lib/shelves/rules";

/* Uma página da estante: lombadas na estante ou grade de capas. */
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
      {books.map((book) => (
        <li key={book.id}>
          <BookPoster {...book} />
        </li>
      ))}
    </ul>
  );
}
