import { createRoute } from "@hono/zod-openapi";

import { CreateBookFormSchema, CreatedBookSchema, StorageUsageSchema, UploadRequestSchema, UploadTicketSchema } from "@rainbound/core/books/contracts";
import { IdParamSchema } from "@rainbound/core/common/contracts";
import { LibraryBookSchema, ListBooksQuerySchema, ListBooksResponseSchema } from "@rainbound/core/library/contracts";
import { createBookFromForm, deleteOwnBook } from "@rainbound/core/library/server/bookCommands";
import { getLibraryBook, listLibraryBooks } from "@rainbound/core/library/server/library";
import { getStorageUsage } from "@rainbound/core/books/server/quota";
import { createBookUploadUrl } from "@rainbound/core/books/server/upload";

import { ApiError } from "../http/errors";
import { authErrors, createRouter, errorResponses, json, notFound, security } from "../http/openapi";
import { requireApprovedUser } from "../http/session";

/*
 * Estante (/v1/books): listar, ver, cadastrar e apagar livros, pedir a URL
 * de envio do arquivo e ver o espaço usado. Tudo do dono da sessão.
 */

const tags = ["Estante"];
const middleware = [requireApprovedUser];

const listBooks = createRoute({
  method: "get",
  path: "/books",
  tags,
  summary: "Livros da estante, com filtros, ordem e página",
  security,
  middleware,
  request: { query: ListBooksQuerySchema },
  responses: { 200: json(ListBooksResponseSchema, "Uma página da estante"), ...authErrors },
});

const getBook = createRoute({
  method: "get",
  path: "/books/{id}",
  tags,
  summary: "Um livro da estante",
  security,
  middleware,
  request: { params: IdParamSchema },
  responses: { 200: json(LibraryBookSchema, "O livro"), ...authErrors, ...notFound },
});

const createBook = createRoute({
  method: "post",
  path: "/books",
  tags,
  summary: "Cadastra um livro",
  description:
    "Multipart com os campos do formulário do site. O arquivo do livro sobe antes, direto ao R2 (POST /books/uploads), e aqui vai só o `filePath`.",
  security,
  middleware,
  request: {
    body: { content: { "multipart/form-data": { schema: CreateBookFormSchema } }, required: true },
  },
  responses: {
    201: json(CreatedBookSchema, "Livro criado"),
    ...authErrors,
    ...errorResponses.conflict,
  },
});

const deleteBook = createRoute({
  method: "delete",
  path: "/books/{id}",
  tags,
  summary: "Apaga um livro (e o arquivo e a capa dele)",
  security,
  middleware,
  request: { params: IdParamSchema },
  responses: { 200: json(CreatedBookSchema, "Livro apagado"), ...authErrors, ...notFound },
});

const requestUpload = createRoute({
  method: "post",
  path: "/books/uploads",
  tags,
  summary: "URL pré-assinada para enviar o arquivo do livro ao R2",
  security,
  middleware,
  request: { body: { content: { "application/json": { schema: UploadRequestSchema } }, required: true } },
  responses: {
    200: json(UploadTicketSchema, "Envie o arquivo com PUT em signedUrl"),
    ...authErrors,
    ...errorResponses.storageLimit,
  },
});

const getStorage = createRoute({
  method: "get",
  path: "/storage",
  tags,
  summary: "Espaço usado pelos arquivos da conta",
  security,
  middleware,
  responses: { 200: json(StorageUsageSchema, "Uso e limite, em bytes"), ...authErrors },
});

export const bookRoutes = createRouter()
  .openapi(listBooks, async (c) => {
    const result = await listLibraryBooks(c.get("user").id, c.req.valid("query"));

    return c.json(result, 200);
  })
  .openapi(getBook, async (c) => {
    const book = await getLibraryBook(c.get("user").id, c.req.valid("param").id);

    return c.json(book, 200);
  })
  .openapi(createBook, async (c) => {
    c.req.valid("form");
    const result = await createBookFromForm(c.get("user").id, await c.req.formData());

    if ("error" in result) throw new ApiError(409, "CONFLICT", result.error);

    return c.json(result, 201);
  })
  .openapi(deleteBook, async (c) => {
    const deleted = await deleteOwnBook(c.get("user").id, c.req.valid("param").id);

    return c.json(deleted, 200);
  })
  .openapi(requestUpload, async (c) => {
    const { fileName, size, bookId } = c.req.valid("json");

    return c.json(await createBookUploadUrl(c.get("user").id, fileName, size, bookId), 200);
  })
  .openapi(getStorage, async (c) => c.json(await getStorageUsage(c.get("user").id), 200));

export type BookRoutes = typeof bookRoutes;
