import { z } from "zod";

import { dateSchema } from "./common";

/* Página do livro (/v1/books/{id}/...): privacidade, cor da lombada, notas, progresso manual, capítulos e o formulário. */

export const PrivacyInputSchema = z.object({ isPrivate: z.boolean() }).meta({ id: "PrivacyInput" });

export const SpineColorInputSchema = z
  .object({ color: z.string().max(40).nullable().meta({ description: "Id da cor (SPINE_COLORS); null volta à automática" }) })
  .meta({ id: "SpineColorInput" });

export const NoteInputSchema = z
  .object({
    text: z.string(),
    location: z.string().nullable().optional(),
  })
  .meta({ id: "NoteInput" });

export const NoteSchema = z
  .object({
    id: z.number().int(),
    text: z.string(),
    location: z.string().nullable(),
    featuredPosition: z.number().int().nullable(),
    createdAt: dateSchema,
    updatedAt: dateSchema,
  })
  .meta({ id: "Note" });

export const NoteResultSchema = z.object({ note: NoteSchema }).meta({ id: "NoteResult" });

export const FeaturedInputSchema = z.object({ featured: z.boolean() }).meta({ id: "FeaturedInput" });

export const MoveInputSchema = z
  .object({ step: z.union([z.literal(-1), z.literal(1)]).meta({ description: "-1: para a frente; 1: para trás" }) })
  .meta({ id: "MoveInput" });

export const ManualProgressSchema = z
  .discriminatedUnion("mode", [
    z.object({ mode: z.literal("page"), page: z.number(), pageCount: z.number() }),
    z.object({ mode: z.literal("percent"), percentage: z.number() }),
  ])
  .meta({ id: "ManualProgress" });

export const ChapterInputSchema = z.object({ chapter: z.number() }).meta({ id: "ChapterInput" });

export const ChapterReleaseSchema = z
  .object({
    releaseStatus: z.string().nullable(),
    releaseWeekday: z.union([z.number(), z.string()]).nullable(),
    latestChapter: z.union([z.number(), z.string()]).nullable(),
  })
  .meta({ id: "ChapterRelease" });

/* Formulário da página do livro (multipart; salvamento automático). Campos conferidos pelo core. */
export const UpdateBookFormSchema = z
  .record(z.string(), z.any())
  .meta({ id: "UpdateBookForm", description: "Os campos do formulário da página do livro (title, creator, status, cover...)" });
