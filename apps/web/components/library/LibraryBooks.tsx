import type { CSSProperties } from "react";

import BookPoster from "@/components/books/BookPoster";
import SelectableItem from "@/components/library/selection/SelectableItem";
import type { Book, ReadingProgress } from "@rainbound/db/client";

/*
 * Uma página da estante em capas (que entram em sequência, .shelf-item-in).
 * Em lombadas, a página é a PagedBookcase (paginada por fileiras).
 */
export default function LibraryBooks({ books }: { books: (Book & { progress: ReadingProgress | null })[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8">
      {books.map((book, index) => (
        <li key={book.id} className="shelf-item-in" style={{ "--i": Math.min(index, 24) } as CSSProperties}>
          <SelectableItem id={book.id} label={book.title}>
            <BookPoster {...book} />
          </SelectableItem>
        </li>
      ))}
    </ul>
  );
}
