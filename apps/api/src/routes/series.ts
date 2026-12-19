import { z } from "zod";

import { IdParamSchema } from "@rainbound/contracts/common";
import {
  AddBooksToSeriesSchema,
  BatchRefSchema,
  BatchStepSchema,
  BookSeriesSchema,
  BookShelvesSchema,
  CreatedSeriesSchema,
  DeleteSeriesQuerySchema,
  FormFieldsSchema,
  ReplaceBatchSchema,
  ShelfInputSchema,
  UpdateSeriesSchema,
  VolumeCoversSchema,
} from "@rainbound/contracts/series";
import { SpineColorInputSchema } from "@rainbound/contracts/bookPage";
import { ShelfSummarySchema, SpineBookSchema } from "@rainbound/contracts/resources";
import { replaceBatchVolume, setVolumeCovers, skipBatchVolume } from "@rainbound/core/library/server/batchCommands";
import {
  addBooksToSeries,
  listMySeriesCandidates,
  listMySeriesSlots,
  setBookSeries,
} from "@rainbound/core/library/server/seriesBookCommands";
import { createSeriesVolumes, deleteSeries, setSeriesSpineColor, updateSeries } from "@rainbound/core/library/server/seriesCommands";
import {
  createShelf,
  deleteShelf,
  listMyShelves,
  listShelfPickerBooks,
  setBookShelves,
  updateShelf,
} from "@rainbound/core/shelves/server/commands";

import { endpoint } from "../http/endpoint";
import { rule } from "../http/errors";
import { createRouter } from "../http/openapi";

export const seriesRoutes = createRouter();
const tags = ["Séries"];
const shelfTags = ["Prateleiras"];

endpoint(seriesRoutes, {
  method: "post",
  path: "/series",
  tags,
  summary: "Cria uma série com os volumes (ou acrescenta volumes a uma existente, com seriesId)",
  body: FormFieldsSchema,
  multipart: true,
  response: CreatedSeriesSchema,
  status: 201,
  handler: async ({ user, formData }) => rule(await createSeriesVolumes(user.id, formData!)),
});

endpoint(seriesRoutes, {
  method: "patch",
  path: "/series/{id}",
  tags,
  summary: "Edita nome, autor, tipo e total da série",
  params: IdParamSchema,
  body: UpdateSeriesSchema,
  handler: async ({ user, params, body }) => {
    rule(
      await updateSeries(user.id, {
        id: params.id,
        name: body.name,
        creator: body.creator,
        type: body.type,
        totalVolumes: body.totalVolumes ?? null,
        renameVolumes: body.renameVolumes ?? false,
      }),
    );
  },
});

endpoint(seriesRoutes, {
  method: "put",
  path: "/series/{id}/spine-color",
  tags,
  summary: "Cor da lombada da série",
  params: IdParamSchema,
  body: SpineColorInputSchema,
  handler: async ({ user, params, body }) => {
    rule(await setSeriesSpineColor(user.id, params.id, body.color));
  },
});

endpoint(seriesRoutes, {
  method: "delete",
  path: "/series/{id}",
  tags,
  summary: "Apaga a série (com withVolumes=true, os livros dela também)",
  params: IdParamSchema,
  query: DeleteSeriesQuerySchema,
  handler: ({ user, params, query }) => deleteSeries(user.id, params.id, query.withVolumes ?? false),
});

endpoint(seriesRoutes, {
  method: "post",
  path: "/series/batch/skip",
  tags,
  summary: '"Pular" na edição em sequência do lote',
  body: BatchRefSchema,
  response: BatchStepSchema,
  handler: ({ user, body }) => skipBatchVolume(user.id, body),
});

endpoint(seriesRoutes, {
  method: "post",
  path: "/series/batch/replace",
  tags,
  summary: '"Da estante" na edição em sequência do lote',
  body: ReplaceBatchSchema,
  response: BatchStepSchema,
  handler: async ({ user, body }) => rule(await replaceBatchVolume(user.id, body.batch, body.pickedId)),
});

endpoint(seriesRoutes, {
  method: "put",
  path: "/series/{id}/covers",
  tags,
  summary: "Põe as capas achadas nos volumes",
  params: IdParamSchema,
  body: VolumeCoversSchema,
  handler: async ({ user, params, body }) => {
    rule(await setVolumeCovers(user.id, params.id, body.entries));
  },
});

endpoint(seriesRoutes, {
  method: "get",
  path: "/series/slots",
  tags,
  summary: "Séries da pessoa com os volumes ocupados (para escolher onde pôr um livro)",
  response: z.unknown(),
  handler: ({ user }) => listMySeriesSlots(user.id),
});

endpoint(seriesRoutes, {
  method: "get",
  path: "/series/{id}/candidates",
  tags,
  summary: "Livros da estante que podem entrar na série",
  params: IdParamSchema,
  response: z.unknown(),
  handler: ({ user, params }) => listMySeriesCandidates(user.id, params.id),
});

endpoint(seriesRoutes, {
  method: "post",
  path: "/series/{id}/books",
  tags,
  summary: "Põe livros da estante na série",
  params: IdParamSchema,
  body: AddBooksToSeriesSchema,
  handler: async ({ user, params, body }) => {
    rule(await addBooksToSeries(user.id, params.id, body.entries));
  },
});

endpoint(seriesRoutes, {
  method: "put",
  path: "/books/{id}/series",
  tags,
  summary: "Põe o livro numa série (ou tira, com seriesId null)",
  params: IdParamSchema,
  body: BookSeriesSchema,
  handler: async ({ user, params, body }) => {
    rule(await setBookSeries(user.id, params.id, body.seriesId, body.volume));
  },
});

endpoint(seriesRoutes, {
  method: "get",
  path: "/shelves",
  tags: shelfTags,
  summary: "Prateleiras da pessoa",
  response: z.array(ShelfSummarySchema),
  handler: ({ user }) => listMyShelves(user.id),
});

endpoint(seriesRoutes, {
  method: "get",
  path: "/shelves/picker-books",
  tags: shelfTags,
  summary: "Livros para o seletor de uma prateleira",
  response: z.array(SpineBookSchema),
  handler: ({ user }) => listShelfPickerBooks(user.id),
});

endpoint(seriesRoutes, {
  method: "post",
  path: "/shelves",
  tags: shelfTags,
  summary: "Cria uma prateleira",
  body: ShelfInputSchema,
  response: z.object({ id: z.number().int() }),
  status: 201,
  handler: async ({ user, body }) => rule(await createShelf(user.id, body)),
});

endpoint(seriesRoutes, {
  method: "patch",
  path: "/shelves/{id}",
  tags: shelfTags,
  summary: "Edita uma prateleira",
  params: IdParamSchema,
  body: ShelfInputSchema,
  response: z.object({ id: z.number().int() }),
  handler: async ({ user, params, body }) => rule(await updateShelf(user.id, params.id, body)),
});

endpoint(seriesRoutes, {
  method: "delete",
  path: "/shelves/{id}",
  tags: shelfTags,
  summary: "Apaga uma prateleira (os livros ficam)",
  params: IdParamSchema,
  handler: ({ user, params }) => deleteShelf(user.id, params.id),
});

endpoint(seriesRoutes, {
  method: "put",
  path: "/books/{id}/shelves",
  tags: shelfTags,
  summary: "Prateleiras do livro",
  params: IdParamSchema,
  body: BookShelvesSchema,
  response: z.object({ ok: z.literal(true) }),
  handler: async ({ user, params, body }) => rule(await setBookShelves(user.id, params.id, body.shelfIds)),
});
