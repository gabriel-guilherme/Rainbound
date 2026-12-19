import type { SeriesSummary as SeriesShelfItem } from "@rainbound/contracts/resources";
import type { LibraryContext } from "@rainbound/contracts/views";
import type { SpineBook } from "@rainbound/core/books/spine";

/* O que a estante recebe da API além dos livros (GET /v1/library/context). */
export type { LibraryContext };
export type LibraryShelf = LibraryContext["shelves"][number];

/* Um livro como lombada, com as prateleiras (GET /v1/library/spines). */
export type LibrarySpine = SpineBook & { shelves: { shelfId: number }[] };

export type { SeriesShelfItem, SpineBook };
