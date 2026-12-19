import { z } from "zod";

import { ReadingStatus } from "@rainbound/core/common/enums";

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
