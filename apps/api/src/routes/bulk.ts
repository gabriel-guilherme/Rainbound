import {
  BulkBooksSchema,
  BulkPrivacySchema,
  BulkResultSchema,
  BulkShelfSchema,
  BulkShelvesSchema,
  BulkStatusSchema,
} from "@rainbound/contracts/bulk";
import {
  deleteOwnBooks,
  deleteOwnShelves,
  setBooksPrivacy,
  setBooksShelf,
  setBooksStatus,
} from "@rainbound/core/library/server/bulkCommands";

import { endpoint } from "../http/endpoint";
import { rule } from "../http/errors";
import { createRouter } from "../http/openapi";

/*
 * Ações em massa da seleção da estante (/v1/library/bulk/...). Caminhos
 * fixos, fora de /books/{id}. A regra fica no core (books/bulkCommands.ts).
 */

export const bulkRoutes = createRouter();

const tags = ["Estante"];

endpoint(bulkRoutes, {
  method: "post",
  path: "/library/bulk/delete",
  tags,
  summary: "Apaga vários livros (com os arquivos e as capas)",
  body: BulkBooksSchema,
  response: BulkResultSchema,
  handler: ({ user, body }) => deleteOwnBooks(user.id, body.bookIds),
});

endpoint(bulkRoutes, {
  method: "post",
  path: "/library/bulk/status",
  tags,
  summary: "Mesmo status para vários livros",
  body: BulkStatusSchema,
  response: BulkResultSchema,
  handler: async ({ user, body }) => rule(await setBooksStatus(user.id, body.bookIds, body.status)),
});

endpoint(bulkRoutes, {
  method: "post",
  path: "/library/bulk/privacy",
  tags,
  summary: "Torna vários livros privados ou públicos",
  body: BulkPrivacySchema,
  response: BulkResultSchema,
  handler: ({ user, body }) => setBooksPrivacy(user.id, body.bookIds, body.isPrivate),
});

endpoint(bulkRoutes, {
  method: "post",
  path: "/library/bulk/shelf",
  tags,
  summary: "Coloca vários livros numa prateleira ou tira dela",
  body: BulkShelfSchema,
  response: BulkResultSchema,
  handler: async ({ user, body }) => rule(await setBooksShelf(user.id, body.bookIds, body.shelfId, body.action)),
});

endpoint(bulkRoutes, {
  method: "post",
  path: "/library/bulk/delete-shelves",
  tags,
  summary: "Apaga várias prateleiras (os livros ficam)",
  body: BulkShelvesSchema,
  response: BulkResultSchema,
  handler: ({ user, body }) => deleteOwnShelves(user.id, body.shelfIds),
});
