import { z } from "zod";

/*
 * Contratos da API das prateleiras.
 */

export const ShelfSummarySchema = z
  .object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().nullable(),
    color: z.string(),
  })
  .meta({ id: "ShelfSummary" });

export const ShelfInputSchema = z
  .object({
    name: z.string(),
    description: z.string().optional(),
    color: z.string(),
    bookIds: z.array(z.number().int()),
  })
  .meta({ id: "ShelfInput" });

export const BookShelvesSchema = z.object({ shelfIds: z.array(z.number().int()) }).meta({ id: "BookShelves" });
