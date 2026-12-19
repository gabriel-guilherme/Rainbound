import type { getLibraryContext } from "@rainbound/core/views/library";
import type { SpineBook } from "@rainbound/core/books/spine";
import type { SeriesShelfItem } from "@rainbound/core/shelves/groups";

/* O que a estante recebe da API além dos livros (GET /v1/library/context). */
export type LibraryContext = Awaited<ReturnType<typeof getLibraryContext>>;
export type LibraryShelf = LibraryContext["shelves"][number];

/* Um livro como lombada, com as prateleiras (GET /v1/library/spines). */
export type LibrarySpine = SpineBook & { shelves: { shelfId: number }[] };

export type { SeriesShelfItem, SpineBook };
