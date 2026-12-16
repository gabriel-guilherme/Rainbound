import { z } from "zod";

import { ContentType, FileFormat, ReadingStatus, ReleaseStatus } from "@rainbound/db/enums";

import { dateSchema } from "./common";

/*
 * Livros da estante (/v1/books). O livro sai com todos os campos do banco
 * (o dono vê tudo), na mesma forma do modelo do Prisma: os componentes do
 * web usam um ou outro sem conversão.
 */

export const ReadingProgressSchema = z
  .object({
    id: z.number().int(),
    bookId: z.number().int(),
    currentPosition: z.number().int(),
    totalPositions: z.number().int().nullable(),
    percentage: z.number(),
    locator: z.string().nullable(),
    updatedAt: dateSchema,
  })
  .meta({ id: "ReadingProgress" });

export const BookSchema = z
  .object({
    id: z.number().int(),
    userId: z.string().nullable(),
    title: z.string(),
    creator: z.string().nullable(),
    description: z.string().nullable(),
    type: z.enum(ContentType),
    format: z.enum(FileFormat).nullable(),
    pageCount: z.number().int().nullable(),
    rating: z.number().int().nullable(),
    filePath: z.string().nullable(),
    readUrl: z.string().nullable(),
    fileSize: z.number().int().nullable(),
    coverUrl: z.string().nullable(),
    coverPublicId: z.string().nullable(),
    spineColor: z.string().nullable(),
    status: z.enum(ReadingStatus),
    startedAt: dateSchema.nullable(),
    finishedAt: dateSchema.nullable(),
    isPrivate: z.boolean(),
    seriesId: z.number().int().nullable(),
    volumeNumber: z.number().nullable(),
    workId: z.number().int().nullable(),
    byChapters: z.boolean(),
    releaseStatus: z.enum(ReleaseStatus).nullable(),
    releaseWeekday: z.number().int().nullable(),
    latestChapter: z.number().nullable(),
    latestChapterAt: dateSchema.nullable(),
    createdAt: dateSchema,
    updatedAt: dateSchema,
  })
  .meta({ id: "Book" });

export type BookDto = z.infer<typeof BookSchema>;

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

/* URL pré-assinada para o cliente enviar o arquivo direto ao R2. */
export const UploadRequestSchema = z
  .object({
    fileName: z.string().min(1).max(500),
    size: z.number().int().positive(),
    /* Livro cujo arquivo será trocado (o espaço dele não conta). */
    bookId: z.number().int().positive().optional(),
  })
  .meta({ id: "UploadRequest" });

export const UploadTicketSchema = z
  .object({
    path: z.string(),
    signedUrl: z.string(),
    contentType: z.string(),
  })
  .meta({ id: "UploadTicket" });

export type UploadTicket = z.infer<typeof UploadTicketSchema>;

export const StorageUsageSchema = z
  .object({
    used: z.number().int().meta({ description: "Bytes usados" }),
    limit: z.number().int().meta({ description: "Limite em bytes" }),
  })
  .meta({ id: "StorageUsage" });

/*
 * Cadastro (multipart/form-data, os mesmos campos do formulário do site).
 * `cover`: imagem da capa (opcional); `filePath`: caminho devolvido pelo
 * pedido de envio, depois de o arquivo subir ao R2. `shelfIds` pode
 * repetir. Os demais são conferidos pelas regras do core.
 */
const optionalText = z.string().optional();

export const CreateBookFormSchema = z
  .object({
    title: z.string().trim().min(1, "Informe o título."),
    creator: z.string().trim().min(1, "Informe o autor."),
    type: optionalText,
    status: optionalText,
    rating: optionalText,
    notes: optionalText,
    coverUrl: optionalText,
    cover: z.any().optional().meta({ type: "string", format: "binary" }),
    filePath: optionalText,
    pageCount: optionalText,
    readUrl: optionalText,
    isPrivate: optionalText.meta({ description: '"on" para livro privado' }),
    sourceKey: optionalText,
    workId: optionalText,
    trackBy: optionalText.meta({ description: '"chapters" para acompanhar por capítulos' }),
    seriesId: optionalText,
    volumeNumber: optionalText,
    shelfIds: z.union([z.string(), z.array(z.string())]).optional(),
  })
  .meta({ id: "CreateBookForm" });

export const CreatedBookSchema = z
  .object({
    id: z.number().int(),
    seriesId: z.number().int().nullable(),
  })
  .meta({ id: "CreatedBook" });

export type CreatedBook = z.infer<typeof CreatedBookSchema>;

/* ---- Página do livro ---- */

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

/* ---- Leitor ---- */

export const ProgressDataSchema = z
  .object({
    currentPosition: z.number(),
    totalPositions: z.number(),
    percentage: z.number(),
    locator: z.string().nullable().optional(),
  })
  .meta({ id: "ProgressData" });

export const BookmarkInputSchema = z
  .object({ name: z.string(), position: ProgressDataSchema })
  .meta({ id: "BookmarkInput" });

export const BookmarkRenameSchema = z.object({ name: z.string() }).meta({ id: "BookmarkRename" });

export const BookmarkParamsSchema = z.object({
  id: z.coerce.number().int().positive().meta({ param: { name: "id", in: "path" } }),
  bookmarkId: z.coerce.number().int().positive().meta({ param: { name: "bookmarkId", in: "path" } }),
});

export const DailyGoalSchema = z.object({ minutes: z.number().int() }).meta({ id: "DailyGoal" });

export const ReadingTimeSchema = z
  .object({ timeZone: z.string(), entries: z.array(z.unknown()) })
  .meta({ id: "ReadingTime" });
