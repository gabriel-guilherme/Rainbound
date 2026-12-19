import { z } from "zod";

import { ReadingStatus } from "../common/enums";

/*
 * Contratos da API das preferências da conta.
 */

/* Preferências da conta (leitor, estante, aparência, tutoriais): o formato fica em core/preferences. */
export const PreferencesSchema = z
  .record(z.string(), z.unknown())
  .meta({ id: "Preferences", description: "Formato em packages/core/src/preferences/rules.ts" });

/* As escolhas da estante salvas na conta (core/preferences/library.ts). */
export const LibraryPreferencesSchema = z
  .object({
    view: z.enum(["spines", "covers"]),
    sort: z.enum(["added_desc", "added_asc", "title_asc", "title_desc", "progress_desc", "progress_asc"]),
    shelves: z.boolean(),
    shelfLayout: z.object({ order: z.array(z.string()), collapsed: z.array(z.string()) }),
    hideSeries: z.boolean(),
    status: z.enum(ReadingStatus).nullable(),
  })
  .meta({ id: "LibraryPreferences" });
