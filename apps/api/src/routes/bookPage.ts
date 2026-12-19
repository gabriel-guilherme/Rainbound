import { z } from "zod";

import { BookQuickViewSchema, FeaturedInputSchema, MoveInputSchema, NoteInputSchema, NoteResultSchema, PrivacyInputSchema, SpineColorInputSchema, UpdateBookFormSchema } from "@rainbound/core/books/contracts";
import { IdParamSchema } from "@rainbound/core/common/contracts";
import { ChapterInputSchema, ChapterReleaseSchema, ManualProgressSchema } from "@rainbound/core/reading/contracts";
import {
  abandonBook,
  removeBookCover,
  removeBookFile,
  setBookPrivacy,
  setBookSpineColor,
  updateBook,
} from "@rainbound/core/library/server/bookEdits";
import {
  addBookNote,
  deleteBookNote,
  moveFeaturedNote,
  setNoteFeatured,
  updateBookNote,
} from "@rainbound/core/books/server/noteCommands";
import { logChapterProgress, logReadingProgress, updateChapterRelease } from "@rainbound/core/reading/server/progressCommands";
import { getBookQuickViewData } from "@rainbound/core/books/server/quickView";

import { endpoint } from "../http/endpoint";
import { found, rule } from "../http/errors";
import { createRouter } from "../http/openapi";

export const bookPageRoutes = createRouter();
const tags = ["Livro"];
const notes = ["Notas"];

endpoint(bookPageRoutes, {
  method: "patch",
  path: "/books/{id}",
  tags,
  summary: "Salva o livro (campos do formulário; capa e arquivo novos opcionais)",
  params: IdParamSchema,
  body: UpdateBookFormSchema,
  multipart: true,
  handler: ({ user, params, formData }) => updateBook(user.id, params.id, formData!),
});

endpoint(bookPageRoutes, {
  method: "get",
  path: "/books/{id}/quick-view",
  tags,
  summary: "Dados da janela rápida do livro",
  params: IdParamSchema,
  response: BookQuickViewSchema,
  handler: async ({ user, params }) => found(await getBookQuickViewData(user.id, params.id), "Livro não encontrado."),
});

endpoint(bookPageRoutes, {
  method: "delete",
  path: "/books/{id}/file",
  tags,
  summary: "Tira o arquivo do livro (libera o espaço; os marcadores saem junto)",
  params: IdParamSchema,
  handler: ({ user, params }) => removeBookFile(user.id, params.id),
});

endpoint(bookPageRoutes, {
  method: "delete",
  path: "/books/{id}/cover",
  tags,
  summary: "Tira a capa do livro (volta à padrão)",
  params: IdParamSchema,
  handler: ({ user, params }) => removeBookCover(user.id, params.id),
});

endpoint(bookPageRoutes, {
  method: "put",
  path: "/books/{id}/privacy",
  tags,
  summary: "Liga ou desliga o livro privado",
  params: IdParamSchema,
  body: PrivacyInputSchema,
  handler: ({ user, params, body }) => setBookPrivacy(user.id, params.id, body.isPrivate),
});

endpoint(bookPageRoutes, {
  method: "put",
  path: "/books/{id}/spine-color",
  tags,
  summary: "Cor da lombada",
  params: IdParamSchema,
  body: SpineColorInputSchema,
  handler: async ({ user, params, body }) => {
    rule(await setBookSpineColor(user.id, params.id, body.color));
  },
});

endpoint(bookPageRoutes, {
  method: "post",
  path: "/books/{id}/abandon",
  tags,
  summary: 'Marca como "Abandonado"',
  params: IdParamSchema,
  handler: ({ user, params }) => abandonBook(user.id, params.id),
});

endpoint(bookPageRoutes, {
  method: "post",
  path: "/books/{id}/progress",
  tags,
  summary: "Registro manual de leitura (página ou porcentagem)",
  params: IdParamSchema,
  body: ManualProgressSchema,
  handler: ({ user, params, body }) => logReadingProgress(user.id, params.id, body),
});

endpoint(bookPageRoutes, {
  method: "post",
  path: "/books/{id}/chapter",
  tags,
  summary: 'Modo capítulo: "parei no capítulo N"',
  params: IdParamSchema,
  body: ChapterInputSchema,
  handler: ({ user, params, body }) => logChapterProgress(user.id, params.id, body.chapter),
});

endpoint(bookPageRoutes, {
  method: "put",
  path: "/books/{id}/release",
  tags,
  summary: "Modo capítulo: situação, dia de lançamento e último capítulo lançado",
  params: IdParamSchema,
  body: ChapterReleaseSchema,
  handler: ({ user, params, body }) => updateChapterRelease(user.id, params.id, body),
});

endpoint(bookPageRoutes, {
  method: "post",
  path: "/books/{id}/notes",
  tags: notes,
  summary: "Adiciona uma nota ao livro",
  params: IdParamSchema,
  body: NoteInputSchema,
  response: NoteResultSchema,
  status: 201,
  handler: async ({ user, params, body }) => rule(await addBookNote(user.id, params.id, { text: body.text, location: body.location ?? null })),
});

endpoint(bookPageRoutes, {
  method: "patch",
  path: "/notes/{id}",
  tags: notes,
  summary: "Edita uma nota",
  params: IdParamSchema,
  body: NoteInputSchema,
  response: NoteResultSchema,
  handler: async ({ user, params, body }) => rule(await updateBookNote(user.id, params.id, { text: body.text, location: body.location ?? null })),
});

endpoint(bookPageRoutes, {
  method: "delete",
  path: "/notes/{id}",
  tags: notes,
  summary: "Apaga uma nota",
  params: IdParamSchema,
  handler: async ({ user, params }) => {
    rule(await deleteBookNote(user.id, params.id));
  },
});

endpoint(bookPageRoutes, {
  method: "put",
  path: "/notes/{id}/featured",
  tags: notes,
  summary: "Põe ou tira a nota do destaque do perfil",
  params: IdParamSchema,
  body: FeaturedInputSchema,
  handler: async ({ user, params, body }) => {
    rule(await setNoteFeatured(user.id, params.id, body.featured));
  },
});

endpoint(bookPageRoutes, {
  method: "post",
  path: "/notes/{id}/move",
  tags: notes,
  summary: "Anda uma casa no destaque do perfil",
  params: IdParamSchema,
  body: MoveInputSchema,
  handler: ({ user, params, body }) => moveFeaturedNote(user.id, params.id, body.step),
});
