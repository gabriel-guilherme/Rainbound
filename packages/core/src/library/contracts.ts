import { z } from "zod";

import { ContentType, ReadingStatus } from "../common/enums";
import { BookSchema, ReadingProgressSchema, SpineBookSchema } from "../books/contracts";

/*
 * Contratos da API da estante: listagem de livros e lombadas e as ações em
 * massa.
 */

/* Livro como a estante mostra: com progresso, prateleiras e a série. */
export const LibraryBookSchema = BookSchema.extend({
  progress: ReadingProgressSchema.nullable(),
  shelves: z.array(z.object({ shelfId: z.number().int() })),
  series: z.object({ name: z.string(), spineColor: z.string().nullable() }).nullable(),
}).meta({ id: "LibraryBook" });

export type LibraryBookDto = z.infer<typeof LibraryBookSchema>;

/* Filtros da estante. Sem `page`, a primeira; com `all=true`, todos (sem páginas). */
export const ListBooksQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.enum(ReadingStatus).optional(),
  type: z.enum(ContentType).optional(),
  shelfId: z.coerce.number().int().positive().optional(),
  hideSeries: z.stringbool().optional(),
  sort: z.string().optional().meta({
    description: "added_desc (padrão), added_asc, title_asc, title_desc, progress_desc...",
  }),
  page: z.coerce.number().int().positive().optional(),
  all: z.stringbool().optional(),
});

/* Os filtros como o cliente monta (na URL, número e booleano viram texto). */
export type ListBooksQuery = {
  q?: string;
  status?: ReadingStatus;
  type?: ContentType;
  shelfId?: number;
  hideSeries?: boolean;
  sort?: string;
  page?: number;
  all?: boolean;
};

export const ListBooksResponseSchema = z
  .object({
    books: z.array(LibraryBookSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  })
  .meta({ id: "BookList" });

/* Filtros da estante em lombadas: os mesmos, sem página (vêm todos). */
export const ListSpinesQuerySchema = ListBooksQuerySchema.omit({ page: true, all: true });

/* Livro como lombada da estante, com as prateleiras (/v1/library/spines). */
export const LibrarySpineSchema = SpineBookSchema.extend({
  shelves: z.array(z.object({ shelfId: z.number().int() })),
}).meta({ id: "LibrarySpine" });

export const LibrarySpineListSchema = z.array(LibrarySpineSchema).meta({ id: "LibrarySpineList" });

/* Ações em massa da estante (/v1/library/bulk/...): a seleção de livros e prateleiras. */

/* No máximo MAX_BULK_ITEMS (core/library/server/bulkCommands.ts) por pedido. */
const bulkIds = z.array(z.number().int().positive()).min(1).max(500);

export const BulkBooksSchema = z.object({ bookIds: bulkIds }).meta({ id: "BulkBooks" });

export const BulkStatusSchema = z
  .object({ bookIds: bulkIds, status: z.enum(ReadingStatus) })
  .meta({ id: "BulkStatus" });

export const BulkPrivacySchema = z
  .object({ bookIds: bulkIds, isPrivate: z.boolean() })
  .meta({ id: "BulkPrivacy" });

export const BulkShelfSchema = z
  .object({
    bookIds: bulkIds,
    shelfId: z.number().int().positive(),
    action: z.enum(["add", "remove"]).meta({ description: '"add" coloca na prateleira; "remove" tira' }),
  })
  .meta({ id: "BulkShelf" });

export const BulkShelvesSchema = z.object({ shelfIds: bulkIds }).meta({ id: "BulkShelves" });

export const BulkResultSchema = z
  .object({ count: z.number().int().meta({ description: "Quantos itens da pessoa a ação alcançou" }) })
  .meta({ id: "BulkResult" });
